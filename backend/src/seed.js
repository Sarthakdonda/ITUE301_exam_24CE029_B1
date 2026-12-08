import { config } from 'dotenv';
import mongoose from 'mongoose';
import Hub from './models/Hub.js';

config({ path: new URL('../.env', import.meta.url), override: true });

if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in backend/.env');
await mongoose.connect(process.env.MONGODB_URI);
for (const hub of [
  { name: 'Anand Central', city: 'Anand', pincode: '388001', isOperational: true },
  { name: 'Ahmedabad North', city: 'Ahmedabad', pincode: '380001', isOperational: true },
  { name: 'Vadodara East', city: 'Vadodara', pincode: '390001', isOperational: false }
]) await Hub.updateOne({ name: hub.name }, { $set: hub }, { upsert: true, runValidators: true });
console.log('Seeded 3 hubs');
await mongoose.disconnect();
