const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const sessionsRouter = require('./routes/sessions');
const eventsRouter = require('./routes/events');

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect('mongodb+srv://prakashjha:9HCxyuc9up7KrMw@cluster0.mwessps.mongodb.net', {
  useNewUrlParser: true, useUnifiedTopology: true
}).then(() => console.log('MongoDB connected'))
  .catch(err => console.error(err));

app.use('/api/sessions', sessionsRouter);
app.use('/api/events', eventsRouter);

// serve video files
app.use('/uploads', express.static('uploads'));

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Backend running on port ${port}`);
});
