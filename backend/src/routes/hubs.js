import { Router } from 'express';
import NodeCache from 'node-cache';
import Hub from '../models/Hub.js';
import authGuard from '../middleware/authGuard.js';
import requireRole from '../middleware/requireRole.js';

const router = Router();
const cache = new NodeCache({ stdTTL: 60, checkperiod: 10 });
const KEY = 'hubs:all';

router.post('/', authGuard, requireRole('admin'), async (req, res, next) => {
  try {
    const { name, city, pincode } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 80 || typeof city !== 'string' || !city.trim() || city.trim().length > 80 ||
        typeof pincode !== 'string' || !/^\d{6}$/.test(pincode)) {
      return res.status(400).json({ error: 'Name and city (up to 80 characters), and a six-digit pincode are required' });
    }
    const hub = await Hub.create({ name: name.trim(), city: city.trim(), pincode, isOperational: true });
    cache.del(KEY);
    res.status(201).json(hub);
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'A pickup point with this name already exists in this city' });
    next(error);
  }
});

router.get('/', async (_req, res, next) => {
  try {
    const cached = cache.get(KEY);
    if (cached) return res.set('X-Cache', 'HIT').json(cached);
    const hubs = await Hub.find().sort({ name: 1 }).lean();
    cache.set(KEY, hubs);
    res.set('X-Cache', 'MISS').json(hubs);
  } catch (error) { next(error); }
});

router.patch('/:id', authGuard, requireRole('agent', 'admin'), async (req, res, next) => {
  try {
    if (typeof req.body.isOperational !== 'boolean') return res.status(400).json({ error: 'isOperational must be a Boolean' });
    const hub = await Hub.findByIdAndUpdate(req.params.id, { isOperational: req.body.isOperational }, { returnDocument: 'after', runValidators: true });
    if (!hub) return res.status(404).json({ error: 'Hub not found' });
    cache.del(KEY);
    res.json(hub);
  } catch (error) { next(error); }
});
export default router;
