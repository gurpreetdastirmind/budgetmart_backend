// backend/routes/users.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcryptjs'); // 👈 Import bcrypt

// GET all users
router.get('/', async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, name, email, phone, created_at FROM users ORDER BY id DESC'
    );
    res.json(users);
  } catch (e) { 
    res.status(500).json({ error: e.message }); 
  }
});

// PUT update user profile & password
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { name, phone, currentPassword, newPassword } = req.body;

  try {
    // 1. Check if phone is already taken by another user
    const [existing] = await db.query(
      'SELECT * FROM users WHERE phone=? AND id != ?', 
      [phone, id]
    );
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Phone number already in use by another account' });
    }

    // 2. If user wants to change password, verify current password
    if (newPassword && currentPassword) {
      const [users] = await db.query('SELECT password FROM users WHERE id = ?', [id]);
      if (users.length === 0) return res.status(404).json({ error: 'User not found' });

      const isMatch = await bcrypt.compare(currentPassword, users[0].password);
      if (!isMatch) {
        return res.status(401).json({ error: 'Incorrect current password' });
      }

      // Hash new password and update everything
      const hashedNewPassword = await bcrypt.hash(newPassword, 10);
      await db.query(
        'UPDATE users SET name=?, phone=?, password=? WHERE id=?',
        [name, phone, hashedNewPassword, id]
      );

      return res.json({ success: true, message: 'Profile and password updated successfully' });
    }

    // 3. If no password change, just update name and phone
    await db.query(
      'UPDATE users SET name=?, phone=? WHERE id=?',
      [name, phone, id]
    );

    res.json({ success: true, message: 'Profile updated successfully' });
  } catch (e) {
    console.error('Update Profile Error:', e);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;