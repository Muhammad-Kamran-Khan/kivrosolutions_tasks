// server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

// Import all our new routes
const bookRoutes = require('./Routes/bookRoutes');
const inventoryRoutes = require('./Routes/inventoryRoutes');
const memberRoutes = require('./Routes/memberRoutes');
const loanRoutes = require('./Routes/loanRoutes');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

app.use(cors());
app.use(express.json());

// Use the routes
app.use('/books', bookRoutes); // For managing book metadata
app.use('/inventory', inventoryRoutes); // For managing copies
app.use('/members', memberRoutes); // For managing members
app.use('/loans', loanRoutes); // For checkout/return

app.get('/', (req, res) => res.json({ ok: true, message: 'Library Management API' }));

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB');
    app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });