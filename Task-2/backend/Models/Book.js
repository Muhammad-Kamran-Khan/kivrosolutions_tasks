// models/Book.js
const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  author: { type: String, required: true, trim: true },
  pages: { type: Number, min: 1 },
  genre: { type: String, trim: true },
  publishedDate: { type: Date },
}, {
  timestamps: true // adds createdAt and updatedAt
});

module.exports = mongoose.model('Book', bookSchema);
