const express = require('express');
const router = express.Router();
const Session = require('../models/Session');
const multer = require('multer');
const path = require('path');

// configure storage for video uploads
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function(req, file, cb) {
    const fname = `${req.body.sessionId || Date.now()}_${file.originalname}`;
    cb(null, fname);
  }
});
const upload = multer({ storage });

// create a new session
router.post('/create', async (req, res) => {
  const { candidateName } = req.body;
  const session = new Session({ candidateName });
  await session.save();
  res.json({ sessionId: session._id, candidateName: session.candidateName });
});

// upload video file for session
router.post('/:sessionId/upload-video', upload.single('video'), async (req, res) => {
  const { sessionId } = req.params;
  const session = await Session.findById(sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  session.videoPath = req.file.path;
  session.endedAt = new Date();
  await session.save();
  res.json({ success: true });
});

// get report
router.get('/:sessionId/report', async (req, res) => {
  const { sessionId } = req.params;
  const session = await Session.findById(sessionId).populate('events').exec();
  if (!session) return res.status(404).json({ error: 'Session not found' });
  
  const durationMs = (session.endedAt || new Date()) - session.startedAt;
  const durationSec = Math.round(durationMs / 1000);

  // count events by type
  const eventCounts = {};
  session.events.forEach(ev => {
    eventCounts[ev.type] = (eventCounts[ev.type] || 0) + 1;
  });

  // integrity score: simple formula
  let integrityScore = 100;
  // Deduct 5 points for each time focus lost, 10 points for phone detected etc. (define your own)
  if (eventCounts['face_absent']) integrityScore -= eventCounts['face_absent'] * 5;
  if (eventCounts['looking_away']) integrityScore -= eventCounts['looking_away'] * 2;
  if (eventCounts['multiple_faces']) integrityScore -= eventCounts['multiple_faces'] * 5;
  if (eventCounts['phone_detected']) integrityScore -= eventCounts['phone_detected'] * 10;
  if (eventCounts['notes_detected']) integrityScore -= eventCounts['notes_detected'] * 5;
  if (integrityScore < 0) integrityScore = 0;

  res.json({
    candidateName: session.candidateName,
    interviewDurationSec: durationSec,
    eventCounts,
    integrityScore,
  });
});

module.exports = router;
