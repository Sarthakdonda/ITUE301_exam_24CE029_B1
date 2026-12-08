import { config } from 'dotenv';
import mongoose from 'mongoose';
import app from './app.js';
import { registerNotificationListener } from './events/notificationListener.js';

config({ path: new URL('../.env', import.meta.url), override: true });

const { MONGODB_URI, JWT_SECRET } = process.env;
if (!MONGODB_URI || !JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('Set MONGODB_URI and a JWT_SECRET of at least 32 characters in backend/.env');
  process.exit(1);
}

try {
  let connected = false;
  for (let attempt = 1; attempt <= 4 && !connected; attempt++) {
    try { await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 }); connected = true; }
    catch (error) {
      if (attempt === 4) throw error;
      console.warn(`MongoDB connection attempt ${attempt} failed; retrying…`);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  registerNotificationListener();
  app.listen(Number(process.env.PORT) || 5000, () => console.log(`SwiftParcel API listening on port ${process.env.PORT || 5000}`));
} catch (error) {
  console.error('MongoDB connection failed:', error.message);
  process.exit(1);
}
