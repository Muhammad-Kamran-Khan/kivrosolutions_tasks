// routes/bookRoutes.js
const express = require('express');
const Book = require('../Models/Book');
const router = express.Router();

// POST /books - create book metadata
router.post('/', async (req, res) => {
  try {
    const { title, author, genre, isbn } = req.body;
    if (!title || !author) {
      return res.status(400).json({ error: 'title and author are required' });
    }
    const book = new Book({ title, author, genre, isbn });
    const saved = await book.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /books - list all books (with inventory count)
// This is the key change: we 'lookup' and 'count' the copies
router.get('/', async (req, res) => {
  try {
    const books = await Book.aggregate([
      {
        $lookup: {
          from: 'bookcopies', // The collection name (lowercase, plural)
          localField: '_id',
          foreignField: 'book',
          as: 'copies',
        },
      },
      {
        $addFields: {
          totalStock: { $size: '$copies' },
          availableStock: {
            $size: {
              $filter: {
                input: '$copies',
                as: 'copy',
                cond: { $eq: ['$$copy.status', 'Available'] },
              },
            },
          },
        },
      },
      {
        $project: { copies: 0 }, // Don't send all the copy data
      },
      { $sort: { createdAt: -1 } }
    ]);
    res.json(books);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ... you would add GET /:id, PUT /:id, DELETE /:id here ...
// (Note: Deleting a book should be blocked if copies exist)

module.exports = router;