// Routes/memberRoutes.js
const express = require('express');
const router = express.Router();
const Member = require('../Models/Member');

/**
 * POST /members
 * Registers a new library member.
 */
router.post('/', async (req, res) => {
  const { name, email, memberId } = req.body;

  if (!name || !email || !memberId) {
    return res.status(400).json({ error: 'Name, email, and memberId are required' });
  }

  try {
    // Check for duplicate email or memberId
    const existing = await Member.findOne({ $or: [{ email }, { memberId }] });
    if (existing) {
      return res.status(400).json({ error: 'Email or Member ID already in use' });
    }

    const member = new Member({
      name: name.trim(),
      email: email.trim(),
      memberId: memberId.trim(),
    });

    const savedMember = await member.save();
    res.status(201).json(savedMember);

  } catch (err) {
    console.error('POST /members error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET /members
 * Lists all registered members.
 */
router.get('/', async (req, res) => {
  try {
    const members = await Member.find().sort({ name: 1 });
    res.json(members);
  } catch (err) {
    console.error('GET /members error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET /members/:id
 * Gets a single member's details.
 */
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: 'Invalid Member ID' });
  }

  try {
    const member = await Member.findById(id);
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }
    res.json(member);
  } catch (err) {
    console.error('GET /members/:id error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// You would also add PUT (update) and DELETE routes here.

module.exports = router;