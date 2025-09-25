const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const EventLogSchema = new Schema({
  session: { type: Schema.Types.ObjectId, ref: 'Session' },
  timestamp: Date,
  type: String,   // e.g. "face_absent", "looking_away", "multiple_faces", "phone_detected", "notes_detected"
  detail: String, // optional extra info
});

module.exports = mongoose.model('EventLog', EventLogSchema);
