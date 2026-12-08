import mongoose from 'mongoose';

export function notFound(_req, res) { res.status(404).json({ error: 'Route not found' }); }
export function errorHandler(error, _req, res, _next) {
  if (error instanceof mongoose.Error.ValidationError) return res.status(400).json({ error: 'Validation failed', messages: Object.values(error.errors).map(item => item.message) });
  if (error instanceof mongoose.Error.CastError) return res.status(400).json({ error: 'Invalid ID' });
  if (error.code === 11000) return res.status(409).json({ error: 'Duplicate value', fields: Object.keys(error.keyPattern || {}) });
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) return res.status(400).json({ error: 'Invalid JSON body' });
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
}
