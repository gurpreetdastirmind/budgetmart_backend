// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
require('dotenv').config();

// 1. Setup TWO different Transporter accounts
const adminTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.ADMIN_EMAIL_USER,
    pass: process.env.ADMIN_EMAIL_PASS
  }
});

const customerTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.CUSTOMER_EMAIL_USER,
    pass: process.env.CUSTOMER_EMAIL_PASS
  }
});

// Temporary store for OTPs
const otpStore = {}; 

// 1. SIGN UP (Customer only)
router.post('/signup', async (req, res) => {
  const { name, email, phone, password } = req.body;
  try {
    const [existing] = await db.query('SELECT * FROM users WHERE email=? OR phone=?', [email, phone]);
    if (existing.length > 0) return res.status(400).json({ error: 'Email or Phone already exists' });
    
    const hashedPassword = await bcrypt.hash(password, 10);
    await db.query(
      'INSERT INTO users (name, email, phone, password) VALUES (?,?,?,?)',
      [name, email, phone, hashedPassword]
    );
    res.json({ success: true, message: 'Account created successfully' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// 2. LOGIN (Customer only)
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [users] = await db.query('SELECT * FROM users WHERE email=?', [email]);
    if (users.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user.id, email: user.email }, 
      process.env.JWT_SECRET, 
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({ 
      success: true, 
      token, 
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone } 
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// 3. FORGOT PASSWORD (Admin or Customer)
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  try {
    let role = null;
    let transporter = null;

    // Check if the email belongs to an ADMIN
    const [admins] = await db.query('SELECT * FROM admins WHERE email=?', [email]);
    
    if (admins.length > 0) {
      role = 'Admin';
      transporter = adminTransporter; // Use Admin Gmail
    } else {
      // If not admin, check if it belongs to a CUSTOMER
      const [users] = await db.query('SELECT * FROM users WHERE email=?', [email]);
      if (users.length > 0) {
        role = 'Customer';
        transporter = customerTransporter; // Use Customer Gmail
      }
    }

    if (!role) return res.status(404).json({ error: 'Email not found' });

    // Generate 4-digit OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    otpStore[email] = otp;

    console.log(`\n📧 SENDING OTP TO ${role.toUpperCase()} (${email}): ${otp}\n`);
    
    // Send the email using the correct transporter
    await transporter.sendMail({
      from: `"BudgetMart ${role}" <${role === 'Admin' ? process.env.ADMIN_EMAIL_USER : process.env.CUSTOMER_EMAIL_USER}>`,
      to: email,
      subject: 'Password Reset OTP',
      text: `Your password reset OTP is ${otp}. It expires in 10 minutes.`
    });

    res.json({ success: true, message: 'OTP sent to email' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// 4. RESET PASSWORD (Updates the correct table)
router.post('/reset-password', async (req, res) => {
  const { email, otp, newPassword } = req.body;
  try {
    if (otpStore[email] !== otp) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Check if it's an Admin or Customer to update the correct table
    const [admins] = await db.query('SELECT * FROM admins WHERE email=?', [email]);
    
    if (admins.length > 0) {
      await db.query('UPDATE admins SET password=? WHERE email=?', [hashedPassword, email]);
    } else {
      await db.query('UPDATE users SET password=? WHERE email=?', [hashedPassword, email]);
    }
    
    delete otpStore[email]; // Clear OTP after use
    res.json({ success: true, message: 'Password reset successful' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;