// backend/routes/admin.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcryptjs'); // Make sure this is installed!
require('dotenv').config();

// Admin Login (Checks MySQL admins table)
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Find admin by email in the database
    const [admins] = await db.query('SELECT * FROM admins WHERE email = ?', [email]);
    
    if (admins.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const admin = admins[0];

    // 2. Compare the entered password with the hashed password in the database
    const isMatch = await bcrypt.compare(password, admin.password);
    
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // 3. Success
    res.json({ 
      success: true, 
      token: 'admin-token-demo', 
      admin: { email: admin.email, role: admin.role } 
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Dashboard stats (same as before)
router.get('/stats', async (req, res) => {
  try {
    const [[{ totalProducts }]] = await db.query('SELECT COUNT(*) AS totalProducts FROM products');
    const [[{ totalOrders }]] = await db.query('SELECT COUNT(*) AS totalOrders FROM orders');
    const [[{ totalCategories }]] = await db.query('SELECT COUNT(*) AS totalCategories FROM categories');
    const [[{ revenue }]] = await db.query('SELECT IFNULL(SUM(total),0) AS revenue FROM orders');
    const [[{ activeOrders }]] = await db.query("SELECT COUNT(*) AS activeOrders FROM orders WHERE status != 'Delivered' AND status != 'Cancelled'");

    const [lowStock] = await db.query('SELECT id, name, image, stock FROM products WHERE stock <= 10 ORDER BY stock ASC LIMIT 4');
    const [recentOrders] = await db.query('SELECT id, customer_name, status, total, created_at FROM orders ORDER BY id DESC LIMIT 3');

    res.json({ totalProducts, totalOrders, totalCategories, revenue, activeOrders, lowStock, recentOrders });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;