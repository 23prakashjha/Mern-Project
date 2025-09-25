import React from 'react';
import { BrowserRouter as Router, Routes, Route, useParams, useLocation } from 'react-router-dom';
import StartSession from './components/StartSession';
import InterviewScreen from './components/InterviewScreen';
import Report from './components/Report';

const backendUrl = 'http://localhost:4000';  // change to deployed URL if needed

function InterviewWrapper() {
  const { sessionId } = useParams();
  const query = new URLSearchParams(useLocation().search);
  const name = query.get('name');
  return <InterviewScreen sessionId={sessionId} candidateName={name} backendUrl={backendUrl} />;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<StartSession backendUrl={backendUrl} />} />
        <Route path="/interview/:sessionId" element={<InterviewWrapper />} />
        <Route path="/report/:sessionId" element={<Report backendUrl={backendUrl} />} />
      </Routes>
    </Router>
  );
}

export default App;
