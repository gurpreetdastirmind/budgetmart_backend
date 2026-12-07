const express = require('express');
const router = express.Router();
const db = require('../db');
require('dotenv').config();

// Admin login (simple credential check)
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
    return res.json({ success: true, token: 'admin-token-demo' });
  }
  res.status(401).json({ success: false, message: 'Invalid credentials' });
});

// Dashboard stats
router.get('/stats', async (req, res) => {
  try {
    const [[{ totalProducts }]] = await db.query('SELECT COUNT(*) AS totalProducts FROM products');
    const [[{ totalOrders }]] = await db.query('SELECT COUNT(*) AS totalOrders FROM orders');
    const [[{ totalCategories }]] = await db.query('SELECT COUNT(*) AS totalCategories FROM categories');
    const [[{ revenue }]] = await db.query('SELECT IFNULL(SUM(total),0) AS revenue FROM orders');
    res.json({ totalProducts, totalOrders, totalCategories, revenue });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;