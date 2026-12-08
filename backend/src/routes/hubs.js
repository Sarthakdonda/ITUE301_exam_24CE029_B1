import { Router } from 'express';
import NodeCache from 'node-cache';
import Hub from '../models/Hub.js';
import authGuard from '../middleware/authGuard.js';
import requireRole from '../middleware/requireRole.js';

const router = Router();
const cache = new NodeCache({ stdTTL: 60, checkperiod: 10 });
const KEY = 'hubs:all';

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
