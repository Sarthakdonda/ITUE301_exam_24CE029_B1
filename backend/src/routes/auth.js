import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Customer from '../models/Customer.js';

const router = Router();
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {};
    if (typeof name !== 'string' || !/^[\p{L}]+(?: [\p{L}]+)*$/u.test(name.trim()) || name.trim().length < 2 || name.trim().length > 60) return res.status(400).json({ error: 'Name must be 2–60 letters and spaces only' });
    if (typeof phone !== 'string' || !/^\d{10}$/.test(phone)) return res.status(400).json({ error: 'Phone must have exactly 10 digits' });
    if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'Password must have at least 8 characters' });
    const customer = await Customer.create({ name, email, phone, password: await bcrypt.hash(password, 12), role: 'customer' });
    res.status(201).json({ customer });
  } catch (error) { next(error); }
});
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'Email and password required' });
    const customer = await Customer.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!customer || !(await bcrypt.compare(password, customer.password))) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: customer.id, role: customer.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token, customer: customer.toJSON() });
  } catch (error) { next(error); }
});
export default router;
