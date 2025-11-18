// Routes/inventoryRoutes.js
const express = require('express');
const router = express.Router();
const BookCopy = require('../Models/BookCopy');
const Book = require('../Models/Book');
const mongoose = require('mongoose');

/**
 * POST /inventory
 * Adds a new physical copy of a book to the inventory.
 * We need the book's metadata ID (book) and a unique identifier for the copy.
 */
router.post('/', async (req, res) => {
  const { bookId, copyIdentifier } = req.body;

  if (!mongoose.isValidObjectId(bookId)) {
    return res.status(400).json({ error: 'Invalid Book ID' });
  }
  if (!copyIdentifier || copyIdentifier.trim() === '') {
    return res.status(400).json({ error: 'Copy Identifier (e.g., barcode) is required' });
  }

  try {
    // 1. Check if the book metadata exists
    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ error: 'Book metadata not found' });
    }
    
    // 2. Check if this copy identifier is already used
    const existingCopy = await BookCopy.findOne({ copyIdentifier });
    if (existingCopy) {
      return res.status(400).json({ error: 'Copy Identifier must be unique' });
    }

    // 3. Create and save the new copy
    const newCopy = new BookCopy({
      book: bookId,
      copyIdentifier: copyIdentifier,
      status: 'Available', // Default status
    });

    const savedCopy = await newCopy.save();
    res.status(201).json(savedCopy);

  } catch (err) {
    console.error('POST /inventory error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET /inventory/:bookId
 * Gets all physical copies for a specific book.
 */
router.get('/:bookId', async (req, res) => {
  const { bookId } = req.params;
  if (!mongoose.isValidObjectId(bookId)) {
    return res.status(400).json({ error: 'Invalid Book ID' });
  }

  try {
    const copies = await BookCopy.find({ book: bookId });
    res.json(copies);
  } catch (err) {
    console.error('GET /inventory/:bookId error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * DELETE /inventory/:copyId
 * Removes a physical copy from the library (e.g., lost or damaged).
 */
router.delete('/:copyId', async (req, res) => {
  const { copyId } = req.params;
  if (!mongoose.isValidObjectId(copyId)) {
    return res.status(400).json({ error: 'Invalid Copy ID' });
  }

  try {
    const copy = await BookCopy.findById(copyId);
    if (!copy) {
      return res.status(404).json({ error: 'Book copy not found' });
    }

    // Business rule: Don't delete a copy that is currently "On Loan"
    if (copy.status === 'On Loan') {
      return res.status(400).json({ error: 'Cannot delete a copy that is currently on loan' });
    }

    const deletedCopy = await BookCopy.findByIdAndDelete(copyId);
    res.json({ message: 'Book copy deleted', copy: deletedCopy });

  } catch (err) {
    console.error('DELETE /inventory/:copyId error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});


module.exports = router;