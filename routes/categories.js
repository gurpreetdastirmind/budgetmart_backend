const express = require('express');
const router = express.Router();
const db = require('../db');
const multer = require('multer');
const path = require('path');

// 1. Configure Multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); 
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname)); 
  }
});
const upload = multer({ storage: storage });

// 2. GET all categories
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM categories ORDER BY id DESC');
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// 3. POST a new category (Supports both File Upload and URL)
router.post('/', upload.single('image'), async (req, res) => {
  const { name, imageUrl } = req.body;
  
  // Dynamically get the host (e.g., localhost:5000 or 10.0.2.2:5000)
  const host = req.get('host'); 
  const image = req.file ? `http://${host}/uploads/${req.file.filename}` : imageUrl;

  if (!name) return res.status(400).json({ error: 'Name required' });
  
  try {
    const [r] = await db.query('INSERT INTO categories (name, image) VALUES (?, ?)', [name, image || '']);
    res.json({ id: r.insertId, name, image });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// 4. PUT (Update) a category
router.put('/:id', upload.single('image'), async (req, res) => {
  const { name, imageUrl } = req.body;
  const host = req.get('host');
  
  try {
    if (req.file) {
       const newImage = `http://${host}/uploads/${req.file.filename}`;
       await db.query('UPDATE categories SET name=?, image=? WHERE id=?', [name, newImage, req.params.id]);
    } else if (imageUrl) {
       await db.query('UPDATE categories SET name=?, image=? WHERE id=?', [name, imageUrl, req.params.id]);
    } else {
       await db.query('UPDATE categories SET name=? WHERE id=?', [name, req.params.id]);
    }
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// 5. DELETE a category
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM categories WHERE id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;