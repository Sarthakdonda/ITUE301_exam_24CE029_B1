import mongoose from 'mongoose';

export default function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};
  if (!mongoose.isValidObjectId(originHubId) || typeof destinationCity !== 'string' || !destinationCity.trim() ||
      typeof weightKg !== 'number' || !Number.isFinite(weightKg) || weightKg < 0.1 || weightKg > 30 ||
      !['standard', 'express'].includes(serviceType)) {
    return res.status(400).json({ error: 'Valid originHubId, destinationCity, weightKg (0.1-30), and serviceType are required' });
  }
  next();
}
