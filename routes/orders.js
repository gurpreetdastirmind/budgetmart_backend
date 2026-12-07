// backend/routes/orders.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all orders with their items
router.get('/', async (req, res) => {
  try {
    // 1. Fetch all orders
    const [orders] = await db.query('SELECT * FROM orders ORDER BY id DESC');
    
    // 2. For each order, fetch its items
    const ordersWithItems = await Promise.all(orders.map(async (order) => {
      const [items] = await db.query(`
        SELECT oi.quantity, oi.price, p.name, p.image 
        FROM order_items oi
        LEFT JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
      `, [order.id]);
      
      return { ...order, items };
    }));

    res.json(ordersWithItems);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST new order
router.post('/', async (req, res) => {
  const { customer_name, phone, address, total, items, payment_method } = req.body;
  try {
    const [r] = await db.query(
     'INSERT INTO orders (customer_name, phone, address, total, status, payment_method) VALUES (?,?,?,?,?,?)',
    [customer_name, phone, address, total, 'Pending', payment_method]
    );
    const orderId = r.insertId;

    if (Array.isArray(items)) {
      for (const it of items) {
        await db.query(
          'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?,?,?,?)',
          [orderId, it.productId, it.quantity, it.price]
        );
      }
    }
    res.json({ id: orderId, success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// UPDATE order status
router.patch('/:id/status', async (req, res) => {
  try {
    await db.query('UPDATE orders SET status=? WHERE id=?', [req.body.status, req.params.id]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});


router.post('/:id/cancel', async (req, res) => {
  const { reason, notes } = req.body;
  try {
    // Update order status to Cancelled
    await db.query(
      'UPDATE orders SET status = ? WHERE id = ?', 
      ['Cancelled', req.params.id]
    );
    // You could also save the 'reason' in a separate table if you want
    console.log(`Order ${req.params.id} cancelled. Reason: ${reason}`);
    res.json({ success: true, message: 'Order cancelled successfully' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;