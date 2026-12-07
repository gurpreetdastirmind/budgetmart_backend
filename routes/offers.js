const express = require('express');
const router = express.Router();
const db = require('../db');
const multer = require('multer');
const path = require('path');

// Setup multer for banner image upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'uploads/'); },
  filename: (req, file, cb) => { cb(null, Date.now() + path.extname(file.originalname)); }
});
const upload = multer({ storage: storage });

// GET all offers & coupons
router.get('/', async (req, res) => {
  try {
    const [offers] = await db.query('SELECT * FROM offers ORDER BY id DESC LIMIT 1'); // Get latest banner
    const [coupons] = await db.query('SELECT * FROM coupons ORDER BY id DESC');
    res.json({ banner: offers[0] || null, coupons });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST new offer banner
router.post('/banner', upload.single('banner_image'), async (req, res) => {
  const { title, subtitle, bg_color, button_text } = req.body;
  const host = req.get('host');
  const banner_image = req.file ? `http://${host}/uploads/${req.file.filename}` : req.body.imageUrl;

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
  const { code, description, icon, color, icon_color } = req.body;
  try {
    await db.query(
      'INSERT INTO coupons (code, description, icon, color, icon_color) VALUES (?,?,?,?,?)',
      [code, description, icon, color, icon_color]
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