// routes/books.js
const express = require('express');
const mongoose = require('mongoose');
const Book = require('../Models/Book');

const router = express.Router();

// GET /books - list all books
router.get('/', async (req, res) => {
  try {
    const books = await Book.find().sort({ createdAt: -1 });
    res.json(books);
  } catch (err) {
    console.error('GET /books error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /books/:id - single book
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'Invalid book id' });

  try {
    const book = await Book.findById(id);
    if (!book) return res.status(404).json({ error: 'Book not found' });
    res.json(book);
  } catch (err) {
    console.error(`GET /books/${id} error:`, err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /books - create book
router.post('/', async (req, res) => {
  try {
    const { title, author, pages, genre, publishedDate } = req.body;
    if (!title || !author) {
      return res.status(400).json({ error: 'title and author are required' });
    }

    const book = new Book({
      title,
      author,
      pages,
      genre,
      publishedDate: publishedDate ? new Date(publishedDate) : undefined
    });

    const saved = await book.save();
    res.status(201).json(saved);
  } catch (err) {
    console.error('POST /books error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /books/:id - delete book
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'Invalid book id' });

  try {
    const deleted = await Book.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ error: 'Book not found' });
    // return 200 with deleted resource or 204 with no content — we'll return JSON
    res.json({ message: 'Book deleted', book: deleted });
  } catch (err) {
    console.error(`DELETE /books/${id} error:`, err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
