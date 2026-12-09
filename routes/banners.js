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

router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM banners WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/', async (req, res) => {
  const { title, subtitle, imageUrl, bg_color } = req.body;
  
  // Use the provided URL or fall back to null
  const image_url = imageUrl || null; 

  try {
    await db.query(
      'INSERT INTO banners (title, subtitle, image_url, bg_color) VALUES (?,?,?,?)',
      [title, subtitle, image_url, bg_color || '#1565C0']
    );
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/:id', async (req, res) => {
  const { title, subtitle, imageUrl, bg_color } = req.body;
  try {
    await db.query(
      'UPDATE banners SET title=?, subtitle=?, image_url=?, bg_color=? WHERE id=?',
      [title, subtitle, imageUrl, bg_color, req.params.id]
    );
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});


module.exports = router;