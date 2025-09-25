const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const SessionSchema = new Schema({
  candidateName: String,
  startedAt: { type: Date, default: Date.now },
  endedAt: Date,
  videoPath: String,   // path or URL for stored video
  events: [{ type: Schema.Types.ObjectId, ref: 'EventLog' }],
});

module.exports = mongoose.model('Session', SessionSchema);
