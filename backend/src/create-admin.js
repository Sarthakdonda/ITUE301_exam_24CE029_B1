import { config } from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Customer from './models/Customer.js';

config({ path: new URL('../.env', import.meta.url), override: true, quiet: true });
const { ADMIN_EMAIL, ADMIN_PASSWORD, MONGODB_URI } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12 || !MONGODB_URI) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) in backend/.env');
  process.exit(1);
}
let connected = false;
for (let attempt = 1; attempt <= 4 && !connected; attempt++) {
  try { await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 }); connected = true; }
  catch (error) { if (attempt === 4) throw error; await new Promise(resolve => setTimeout(resolve, 1000)); }
}
try {
  const existing = await Customer.findOne({ role: 'admin' });
  if (existing && existing.email !== ADMIN_EMAIL.toLowerCase()) throw new Error('An admin account already exists');
  const password = await bcrypt.hash(ADMIN_PASSWORD, 12);
  if (existing) {
    existing.password = password;
    await existing.save();
  } else {
    await Customer.create({ name: 'SwiftParcel Admin', email: ADMIN_EMAIL, phone: '9999999999', password, role: 'admin' });
  }
  console.log('Single admin account ready:', ADMIN_EMAIL);
} finally { await mongoose.disconnect(); }
