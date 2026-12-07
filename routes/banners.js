const express = require('express');
const router = express.Router();
const db = require('../db');
const multer = require('multer');
const path = require('path');

// Storage for uploaded banner images
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, `banner-${Date.now()}${path.extname(file.originalname)}`)
});
const upload = multer({ storage });

// GET all active banners
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM banners WHERE is_active = true ORDER BY id DESC');
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST new banner
router.post('/', upload.single('image'), async (req, res) => {
  const { title, subtitle, bg_color } = req.body;
  const image_url = req.file ? `/uploads/${req.file.filename}` : null;

  try {
    await db.query(
      'INSERT INTO banners (title, subtitle, image_url, bg_color) VALUES (?,?,?,?)',
      [title, subtitle, image_url, bg_color || '#1565C0']
    );
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;