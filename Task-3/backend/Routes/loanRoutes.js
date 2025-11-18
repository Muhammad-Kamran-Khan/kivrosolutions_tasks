// Routes/loanRoutes.js
const express = require('express');
const router = express.Router();
const Loan = require('../Models/Loan');
const BookCopy = require('../Models/BookCopy');
const Member = require('../Models/Member');
const mongoose = require('mongoose');

/**
 * POST /loans/checkout
 * Checks out a book to a member.
 * Needs the BOOK metadata ID (to find a copy) and the MEMBER's ID.
 */
router.post('/checkout', async (req, res) => {
  // We use bookId (metadata) and memberId (from a search)
  const { bookId, memberId } = req.body;

  if (!mongoose.isValidObjectId(bookId) || !mongoose.isValidObjectId(memberId)) {
    return res.status(400).json({ error: 'Invalid Book or Member ID' });
  }

  try {
    // 1. Find the member
    const member = await Member.findById(memberId);
    if (!member) return res.status(404).json({ error: 'Member not found' });

    // 2. Find an AVAILABLE copy of this book
    const availableCopy = await BookCopy.findOne({ book: bookId, status: 'Available' });
    if (!availableCopy) {
      return res.status(404).json({ error: 'No available copies of this book' });
    }

    // 3. Create the loan
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14); // 2-week loan period
    
    const loan = new Loan({
      bookCopy: availableCopy._id, // Store the ID of the specific copy
      member: member._id,
      dueDate: dueDate,
    });
    const savedLoan = await loan.save();

    // 4. Update the copy's status to "On Loan"
    availableCopy.status = 'On Loan';
    await availableCopy.save();

    res.status(201).json({ message: 'Book checked out successfully', loan: savedLoan });

  } catch (err) {
    console.error('Checkout error:', err);
    res.status(500).json({ error: 'Server error during checkout' });
  }
});

/**
 * POST /loans/return/:loanId
 * Returns a book that was on loan.
 */
router.post('/return/:loanId', async (req, res) => {
  const { loanId } = req.params;
  if (!mongoose.isValidObjectId(loanId)) {
    return res.status(400).json({ error: 'Invalid Loan ID' });
  }
  
  try {
    // 1. Find the loan
    const loan = await Loan.findById(loanId);
    if (!loan) {
      return res.status(404).json({ error: 'Loan not found' });
    }
    if (loan.returnDate) {
      return res.status(400).json({ error: 'Book was already returned' });
    }

    // 2. Update the loan: set the returnDate
    loan.returnDate = new Date();
    await loan.save();

    // 3. Update the book copy's status back to "Available"
    await BookCopy.findByIdAndUpdate(loan.bookCopy, { status: 'Available' });

    res.json({ message: 'Book returned successfully', loan });
  } catch (err) {
    console.error('Return error:', err);
    res.status(500).json({ error: 'Server error during return' });
  }
});

/**
 * GET /loans
 * Gets a list of all loans, populated with details.
 * Useful for an admin dashboard.
 */
router.get('/', async (req, res) => {
  try {
    const loans = await Loan.find()
      .populate({
        path: 'bookCopy',
        populate: { path: 'book', select: 'title author' } // Nested populate
      })
      .populate('member', 'name memberId') // Populate member info
      .sort({ checkoutDate: -1 });
      
    res.json(loans);
  } catch (err) {
    console.error('GET /loans error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;