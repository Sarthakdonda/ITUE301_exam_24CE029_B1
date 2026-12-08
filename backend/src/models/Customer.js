import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60, match: /^[\p{L}]+(?: [\p{L}]+)*$/u },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
  password: { type: String, required: true, select: false },
  phone: { type: String, required: true, trim: true, match: /^\d{10}$/ },
  role: { type: String, enum: ['customer', 'agent', 'admin'], default: 'customer' }
}, { timestamps: true });

customerSchema.index({ role: 1 }, { unique: true, partialFilterExpression: { role: 'admin' } });

customerSchema.set('toJSON', { transform(_doc, ret) { delete ret.password; delete ret.__v; return ret; } });
export default mongoose.model('Customer', customerSchema, 'Customer');
