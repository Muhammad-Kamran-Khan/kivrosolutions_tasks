// models/Book.js
const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  author: { type: String, required: true, trim: true },
  genre: { type: String, trim: true },
  isbn: { type: String, trim: true }, // Good to add for uniqueness
}, { timestamps: true });

module.exports = mongoose.models.Book || mongoose.model("Book", bookSchema);