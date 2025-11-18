// server.js
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// Allow only the Live Server origin(s)
app.use(cors({
  origin: [
    'http://127.0.0.1:5500',
    'http://localhost:5500'
  ]
}));

app.use(express.json());

// Example route (if you want to serve static from Express too — optional)
app.use(express.static(path.join(__dirname, 'public')));

app.post('/contact', (req, res) => {
  const { name, email, message } = req.body || {};
  console.log('Received contact submission:');
  console.log({ name, email, message });

  // simple server-side validation
  if (!name || !email || !message) {
    return res.status(400).json({ status: 'error', message: 'All fields are required' });
  }

  // TODO: save to DB / file / send email
  return res.status(200).json({ status: 'Message received' });
});

app.listen(PORT, () => {
  console.log(`✅ Server listening on http://localhost:${PORT}`);
});
