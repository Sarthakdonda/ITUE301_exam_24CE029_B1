import mongoose from 'mongoose';

const hubSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  city: { type: String, required: true, trim: true, maxlength: 80 },
  pincode: { type: String, required: true, match: /^\d{6}$/ },
  isOperational: { type: Boolean, default: true }
}, { timestamps: true });

hubSchema.index({ name: 1, city: 1 }, { unique: true });

export default mongoose.model('Hub', hubSchema, 'Hub');
