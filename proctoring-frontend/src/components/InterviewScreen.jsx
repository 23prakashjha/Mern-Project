import React, { useRef, useEffect, useState } from "react";
import * as cocoSsd from "@tensorflow-models/coco-ssd";
import * as tf from "@tensorflow/tfjs";
import "@tensorflow/tfjs-backend-webgl";

import { FaceDetector, FilesetResolver } from "@mediapipe/tasks-vision";

import axios from "axios";

function InterviewScreen({ sessionId, candidateName, backendUrl }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const faceDetectorRef = useRef(null);
  const objectDetectorRef = useRef(null);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);

  const lastFacePresentTimeRef = useRef(Date.now());
  const faceAbsentLoggedRef = useRef(false);

  const animationFrameIdRef = useRef(null);

  const [faceModelLoaded, setFaceModelLoaded] = useState(false);
  const [objectModelLoaded, setObjectModelLoaded] = useState(false);

  useEffect(() => {
    async function loadModels() {
      try {
        await tf.setBackend("webgl");
        await tf.ready();
        console.log("TFJS backend:", tf.getBackend());
      } catch (e) {
        console.error("TFJS backend error", e);
      }

      try {
        const obj = await cocoSsd.load();
        objectDetectorRef.current = obj;
        setObjectModelLoaded(true);
        console.log("Coco-SSD loaded");
      } catch (e) {
        console.error("Coco-SSD load error", e);
      }

      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );

        const modelPath =
          "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";

        faceDetectorRef.current = await FaceDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: modelPath,
          },
          runningMode: "video",
          minDetectionConfidence: 0.5,
        });

        setFaceModelLoaded(true);
        console.log("FaceDetector loaded");
      } catch (err) {
        console.error("FaceDetector load error:", err);
        setFaceModelLoaded(false);
      }
    }
    loadModels();
  }, []);

  useEffect(() => {
    async function setupCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await new Promise((resolve) => {
            videoRef.current.onloadedmetadata = () => {
              videoRef.current.play();
              resolve();
            };
          });

          // Set canvas size once after video loads metadata
          const canvas = canvasRef.current;
          if (canvas) {
            canvas.width = videoRef.current.videoWidth;
            canvas.height = videoRef.current.videoHeight;
          }
        }

        mediaRecorderRef.current = new MediaRecorder(stream);
        chunksRef.current = [];

        mediaRecorderRef.current.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
        };
        mediaRecorderRef.current.onstop = async () => {
          const blob = new Blob(chunksRef.current, { type: "video/webm" });
          const formData = new FormData();
          formData.append("video", blob, "interview.webm");
          formData.append("sessionId", sessionId);

          try {
            await axios.post(
              `${backendUrl}/api/sessions/${sessionId}/upload-video`,
              formData,
              { headers: { "Content-Type": "multipart/form-data" } }
            );
            console.log("Video uploaded");
          } catch (e) {
            console.error("Video upload failed", e);
          }
        };

        mediaRecorderRef.current.start();

        runDetectionLoop();
      } catch (e) {
        console.error("Camera setup error", e);
      }
    }

    if (faceModelLoaded && objectModelLoaded) {
      setupCamera();
    }

    return () => {
      // Stop media recorder
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }

      // Stop camera
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      // Cancel animation frame loop
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
    };
  }, [faceModelLoaded, objectModelLoaded, sessionId, backendUrl]);

  async function runDetectionLoop() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext("2d");
    const faceDetector = faceDetectorRef.current;
    const objectDetector = objectDetectorRef.current;

    async function detectFrame() {
      if (
        !video ||
        video.readyState < 2 ||
        !ctx ||
        !faceDetector ||
        !objectDetector
      ) {
        animationFrameIdRef.current = requestAnimationFrame(detectFrame);
        return;
      }

      try {
        const faceResult = await faceDetector.detectForVideo(video, Date.now());
        const faces = faceResult.detections || [];

        const now = Date.now();

        if (faces.length === 0) {
          if (
            now - lastFacePresentTimeRef.current > 10000 &&
            !faceAbsentLoggedRef.current
          ) {
            logEvent("face_absent", "No face visible > 10s");
            faceAbsentLoggedRef.current = true;
          }
        } else {
          lastFacePresentTimeRef.current = now;
          if (faceAbsentLoggedRef.current) {
            faceAbsentLoggedRef.current = false;
          }
        }

        const objResults = await objectDetector.detect(video);

        // Draw video frame
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Draw face boxes
        faces.forEach((face) => {
          const box = face.boundingBox;
          ctx.strokeStyle = "red";
          ctx.lineWidth = 2;
          ctx.strokeRect(box.originX, box.originY, box.width, box.height);
        });

        // Log object detection events
        objResults.forEach(({ class: className, score }) => {
          if (score < 0.5) return;
          if (className === "cell phone" || className === "phone") {
            logEvent("phone_detected", `Phone score: ${score.toFixed(2)}`);
          }
          if (className.includes("book") || className === "notebook") {
            logEvent("notes_detected", `Notes score: ${score.toFixed(2)}`);
          }
        });
      } catch (e) {
        console.error("Detection error", e);
      }

      animationFrameIdRef.current = requestAnimationFrame(detectFrame);
    }

    detectFrame();
  }

  function logEvent(type, detail = "") {
    const timestamp = new Date().toISOString();
    axios
      .post(`${backendUrl}/api/events/${sessionId}/log`, {
        type,
        timestamp,
        detail,
      })
      .catch((e) => console.error("Event log error", e));
  }

  return (
    <div>
      <h2>Interview: {candidateName}</h2>
      <video ref={videoRef} muted playsInline style={{ display: "none" }}></video>
      <canvas ref={canvasRef} style={{ border: "1px solid black" }} />
      {!faceModelLoaded && (
        <div style={{ color: "red" }}>Face model failed to load</div>
      )}
      {!objectModelLoaded && (
        <div style={{ color: "red" }}>Object model failed to load</div>
      )}
    </div>
  );
}

export default InterviewScreen;
