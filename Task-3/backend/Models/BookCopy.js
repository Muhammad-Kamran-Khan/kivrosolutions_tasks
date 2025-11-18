// models/BookCopy.js
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const bookCopySchema = new mongoose.Schema({
  // Links to the Book metadata
  book: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
  // A unique ID for this physical copy (e.g., library barcode)
  copyIdentifier: { type: String, required: true, unique: true },
  status: {
    type: String,
    required: true,
    enum: ['Available', 'On Loan', 'Maintenance'],
    default: 'Available',
  },
}, { timestamps: true });

module.exports = mongoose.model('BookCopy', bookCopySchema);