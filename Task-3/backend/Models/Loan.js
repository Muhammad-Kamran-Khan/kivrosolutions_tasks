// models/Loan.js
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const loanSchema = new mongoose.Schema({
  bookCopy: { type: Schema.Types.ObjectId, ref: 'BookCopy', required: true },
  member: { type: Schema.Types.ObjectId, ref: 'Member', required: true },
  checkoutDate: { type: Date, default: Date.now },
  dueDate: { type: Date, required: true },
  returnDate: { type: Date, default: null }, // null means not yet returned
}, { timestamps: true });

module.exports = mongoose.model('Loan', loanSchema);