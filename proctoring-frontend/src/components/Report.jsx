import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams } from 'react-router-dom';

function Report({ backendUrl }) {
  const { sessionId } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!sessionId) {
      setError("Session ID not found in URL");
      setLoading(false);
      return;
    }
    if (!backendUrl) {
      setError("Backend URL not provided");
      setLoading(false);
      return;
    }

    axios.get(`${backendUrl}/api/sessions/${sessionId}/report`)
      .then(res => {
        console.log("Report data fetched:", res.data);
        setReport(res.data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error fetching report:', err);
        setError('Failed to fetch report.');
        setLoading(false);
      });
  }, [sessionId, backendUrl]);

  if (loading) return <div>Loading report...</div>;
  if (error) return <div style={{ color: 'red' }}>Error: {error}</div>;
  if (!report) return <div>Report not available.</div>;

  // Defensive checks
  const eventCounts = report.eventCounts || {};

  return (
    <div style={{ padding: 40 }}>
      <h2>Proctoring Report</h2>
      <p><strong>Candidate:</strong> {report.candidateName || "N/A"}</p>
      <p><strong>Interview Duration:</strong> {report.interviewDurationSec ?? "N/A"} seconds</p>
      <p><strong>Integrity Score:</strong> {report.integrityScore ?? "N/A"} / 100</p>

      <h3>Event Summary:</h3>
      {Object.keys(eventCounts).length === 0 ? (
        <p>No events recorded.</p>
      ) : (
        <ul>
          {Object.entries(eventCounts).map(([eventType, count]) => (
            <li key={eventType}>
              <strong>{eventType.replace(/_/g, ' ')}:</strong> {count}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default Report;

