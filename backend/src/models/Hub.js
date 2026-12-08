import mongoose from 'mongoose';

const hubSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  pincode: { type: String, required: true, match: /^\d{6}$/ },
  isOperational: { type: Boolean, default: true }
}, { timestamps: true });

export default mongoose.model('Hub', hubSchema, 'Hub');
