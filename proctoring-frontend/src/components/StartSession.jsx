import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function StartSession({ backendUrl }) {
  const [name, setName] = useState('');
  const navigate = useNavigate();

  const handleStart = async () => {
    if (!name.trim()) return alert('Please enter your name.');

    try {
      const res = await axios.post(`${backendUrl}/api/sessions/create`, {
        candidateName: name
      });

      const { sessionId } = res.data;

      // redirect to InterviewScreen
      navigate(`/interview/${sessionId}?name=${encodeURIComponent(name)}`);
    } catch (err) {
      console.error('Error creating session', err);
      alert('Failed to create session.');
    }
  };

  return (
    <div style={{ padding: 40, textAlign: 'center' }}>
      <h2>Start Interview Session</h2>
      <input
        type="text"
        placeholder="Enter Candidate Name"
        value={name}
        onChange={e => setName(e.target.value)}
        style={{ padding: 10, fontSize: 16 }}
      />
      <br /><br />
      <button onClick={handleStart} style={{ padding: '10px 20px', fontSize: 16 }}>
        Start Interview
      </button>
    </div>
  );
}

export default StartSession;
