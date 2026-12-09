// backend/routes/offers.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'uploads/'); },
  filename: (req, file, cb) => { cb(null, Date.now() + path.extname(file.originalname)); }
});
const upload = multer({ storage: storage });

// GET all offers & coupons
router.get('/', async (req, res) => {
  try {
    // Get latest banner
    const [banners] = await db.query('SELECT * FROM offers ORDER BY id DESC LIMIT 1'); 
    // Get all coupons
    const [coupons] = await db.query('SELECT * FROM coupons ORDER BY id DESC');
    
    res.json({ 
      banner: banners[0] || null, 
      coupons: coupons 
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST new banner
router.post('/banner', upload.single('banner_image'), async (req, res) => {
  const { title, subtitle, bg_color, button_text, imageUrl } = req.body;
  const host = req.get('host');
  const banner_image = req.file ? `http://${host}/uploads/${req.file.filename}` : imageUrl;

  try {
    await db.query(
      'INSERT INTO offers (title, subtitle, bg_color, button_text, banner_image) VALUES (?,?,?,?,?)',
      [title, subtitle, bg_color, button_text, banner_image || '']
    );
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST new coupon
router.post('/coupon', async (req, res) => {
  const { code, description, min_cart, expiry } = req.body;
  try {
    await db.query(
      'INSERT INTO coupons (code, description, min_cart, expiry) VALUES (?,?,?,?)',
      [code, description, min_cart || '₹0', expiry || 'No Expiry']
    );
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE coupon
router.delete('/coupon/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM coupons WHERE id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;