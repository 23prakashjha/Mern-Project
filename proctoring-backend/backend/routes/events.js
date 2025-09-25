const express = require('express');
const router = express.Router();
const EventLog = require('../models/EventLog');
const Session = require('../models/Session');

// log an event
router.post('/:sessionId/log', async (req, res) => {
  const { sessionId } = req.params;
  const { type, timestamp, detail } = req.body;
  const session = await Session.findById(sessionId);
  if (!session) return res.status(404).json({ error: 'Session not found' });

  const ev = new EventLog({ session: session._id, timestamp: new Date(timestamp), type, detail });
  await ev.save();
  session.events.push(ev._id);
  await session.save();
  res.json({ success: true });
});

module.exports = router;
