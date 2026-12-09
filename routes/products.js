// backend/routes/products.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => { cb(null, 'uploads/'); },
  filename: (req, file, cb) => { cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname)); }
});
const upload = multer({ storage: storage });

// GET products (supports ?featured=true and ?bestSeller=true filters)
router.get('/', async (req, res) => {
  try {
    const { categoryId, featured, bestSeller, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = `SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id`;
    let countQuery = 'SELECT COUNT(*) as total FROM products';
    let conditions = [];
    let queryParams = [];

    if (categoryId) {
      conditions.push('p.category_id = ?');
      queryParams.push(categoryId);
    }
    if (featured === 'true') {
      conditions.push('p.featured = true');
    }
    if (bestSeller === 'true') {
      conditions.push('p.best_seller = true');
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
      countQuery += ' WHERE ' + conditions.join(' AND ').replace(/p\./g, '');
    }

    query += ' ORDER BY p.id DESC LIMIT ? OFFSET ?';
    const [countResult] = await db.query(countQuery, queryParams);
    const total = countResult[0].total;
    const [rows] = await db.query(query, [...queryParams, parseInt(limit), parseInt(offset)]);

    res.json({ products: rows, total, page: parseInt(page), totalPages: Math.ceil(total / limit) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST: create product with featured + best_seller flags
router.post('/', upload.array('images', 6), async (req, res) => {
  const { name, price, mrp, unit, categoryId, stock, description, tags, imageUrl, variants, featured, bestSeller,couponCode  } = req.body;
  const host = req.get('host');

  let imageUrls = [];
  if (req.files && req.files.length > 0) {
    imageUrls = req.files.map(file => `http://${host}/uploads/${file.filename}`);
  } else if (imageUrl) {
    imageUrls = [imageUrl];
  }

  const mainImage = imageUrls.length > 0 ? imageUrls[0] : '';
  const imagesJson = JSON.stringify(imageUrls);

  if (!name || !categoryId) return res.status(400).json({ error: 'Missing required fields' });

  const toFlag = (v) => (v === 'true' || v === true || v === 1 || v === '1');

  try {
    await db.query(
      'INSERT INTO products (name, price, mrp, unit, image, images, category_id, stock, description, tags, variants, featured, best_seller, coupon_code) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
       [name, price || 0, mrp || 0, unit || '1pc', mainImage, imagesJson, categoryId, stock || 100, description || '', tags || '', variants || '[]', toFlag(featured), toFlag(bestSeller), couponCode || null]
    );
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT: update product with featured + best_seller flags
router.put('/:id', upload.array('images', 6), async (req, res) => {
  const { name, price, mrp, unit, categoryId, stock, description, tags, imageUrl, existingImages, variants, featured, bestSeller } = req.body;
  const host = req.get('host');

  let imageUrls = [];
  if (existingImages) {
    imageUrls = JSON.parse(existingImages);
  }
  if (req.files && req.files.length > 0) {
    const newFiles = req.files.map(file => `http://${host}/uploads/${file.filename}`);
    imageUrls = [...imageUrls, ...newFiles];
  }
  if (imageUrls.length === 0 && imageUrl) {
    imageUrls = [imageUrl];
  }

  const mainImage = imageUrls.length > 0 ? imageUrls[0] : '';
  const imagesJson = JSON.stringify(imageUrls);

  const toFlag = (v) => (v === 'true' || v === true) ? 1 : 0;

  try {
    await db.query(
      'UPDATE products SET name=?, price=?, mrp=?, unit=?, image=?, images=?, category_id=?, stock=?, description=?, tags=?, variants=?, featured=?, best_seller=? WHERE id=?',
      [name, price, mrp, unit, mainImage, imagesJson, categoryId, stock, description, tags, variants || '[]', toFlag(featured), toFlag(bestSeller), req.params.id]
    );
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;