const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all addresses
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM user_addresses ORDER BY id DESC');
    res.json(rows);
  } catch (e) { 
    console.error('GET addresses error:', e);
    res.status(500).json({ error: e.message }); 
  }
});

// POST new address
router.post('/', async (req, res) => {
  const { type, name, phone, address } = req.body;
  
  // Log to make sure the payload arrives
  console.log('📥 Received new address:', { type, name, phone, address });

  try {
    const [r] = await db.query(
      'INSERT INTO user_addresses (type, name, phone, address) VALUES (?,?,?,?)',
      [type || 'Home', name, phone, address]
    );
    res.json({ id: r.insertId, success: true });
  } catch (e) { 
    console.error('❌ POST address error:', e); // <--- Check your terminal for this!
    res.status(500).json({ error: e.message }); 
  }
});

module.exports = router;