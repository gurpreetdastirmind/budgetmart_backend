// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
require('dotenv').config();

// Setup Email Transporter (We use a dummy test account for now)
// To use real emails, replace with Gmail/SendGrid credentials in .env
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || 'test@gmail.com',
    pass: process.env.EMAIL_PASS || 'password'
  }
});

// Temporary store for OTPs (In production, use Redis or Database)
const otpStore = {}; 

// 1. SIGN UP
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

// 2. LOGIN
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [users] = await db.query('SELECT * FROM users WHERE email=?', [email]);
    if (users.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    
    if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

    // 👇 GENERATE JWT TOKEN HERE
    const token = jwt.sign(
      { id: user.id, email: user.email }, 
      process.env.JWT_SECRET, 
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({ 
      success: true, 
      token, // Send token to app
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone } 
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// 3. FORGOT PASSWORD (Send OTP)
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  try {
    const [users] = await db.query('SELECT * FROM users WHERE email=?', [email]);
    if (users.length === 0) return res.status(404).json({ error: 'Email not found' });

    // Generate 4-digit OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    otpStore[email] = otp;

    // Send Email (Comment out the console.log and use the transporter in production)
    console.log(`\n📧 SENDING OTP TO ${email}: ${otp}\n`);
    /*
    await transporter.sendMail({
      from: '"BudgetMart" <noreply@budgetmart.com>',
      to: email,
      subject: 'Password Reset OTP',
      text: `Your password reset OTP is ${otp}. It expires in 10 minutes.`
    });
    */

    res.json({ success: true, message: 'OTP sent to email' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// 4. RESET PASSWORD (Verify OTP & Save New Password)
router.post('/reset-password', async (req, res) => {
  const { email, otp, newPassword } = req.body;
  try {
    if (otpStore[email] !== otp) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password=? WHERE email=?', [hashedPassword, email]);
    
    delete otpStore[email]; // Clear OTP after use
    res.json({ success: true, message: 'Password reset successful' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;