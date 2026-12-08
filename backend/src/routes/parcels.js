import { Router } from 'express';
import { randomInt } from 'node:crypto';
import mongoose from 'mongoose';
import Customer from '../models/Customer.js';
import Hub from '../models/Hub.js';
import Parcel, { STATUSES } from '../models/Parcel.js';
import authGuard from '../middleware/authGuard.js';
import requireRole from '../middleware/requireRole.js';
import validateParcel from '../middleware/validateParcel.js';
import { calculateCharge } from '../utils/charge.js';
import parcelEvents from '../events/parcelEvents.js';

const router = Router();
router.use(authGuard);

router.post('/', requireRole('customer'), validateParcel, async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;
    const hub = await Hub.findById(originHubId);
    if (!hub || !hub.isOperational) return res.status(400).json({ error: 'Origin hub does not exist or is not operational' });
    const trackingId = `SP${Date.now()}${randomInt(10000, 100000)}`;
    const parcel = await Parcel.create({ trackingId, customerId: req.user.id, originHubId, destinationCity, weightKg, serviceType, charge: calculateCharge(weightKg, serviceType) });
    const customer = await Customer.findById(req.user.id).select('email');
    res.on('finish', () => setImmediate(() => parcelEvents.emit('parcelBooked', { trackingId, destinationCity, email: customer?.email || 'unknown' })));
    res.status(201).json(parcel);
  } catch (error) { next(error); }
});

router.get('/my', requireRole('customer'), async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id }).sort({ createdAt: -1 }).populate('originHubId', 'name city').lean();
    res.json(parcels);
  } catch (error) { next(error); }
});

router.get('/manage', requireRole('agent', 'admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.query.originHubId)) return res.status(400).json({ error: 'Select a valid origin hub' });
    const parcels = await Parcel.find({ originHubId: req.query.originHubId }).sort({ createdAt: -1 })
      .populate('customerId', 'name phone email').lean();
    res.json(parcels);
  } catch (error) { next(error); }
});

router.patch('/:id/cancel', requireRole('customer'), async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ error: 'Parcel not found' });
    if (String(parcel.customerId) !== req.user.id) return res.status(403).json({ error: 'You do not own this parcel' });
    if (parcel.status !== 'booked') return res.status(400).json({ error: 'Only booked parcels can be cancelled' });
    const updated = await Parcel.findOneAndUpdate({ _id: parcel.id, status: 'booked' }, { status: 'cancelled' }, { returnDocument: 'after', runValidators: true });
    if (!updated) return res.status(409).json({ error: 'Parcel status changed; refresh and try again' });
    res.json(updated);
  } catch (error) { next(error); }
});

router.patch('/:id/status', requireRole('agent', 'admin'), async (req, res, next) => {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) return res.status(404).json({ error: 'Parcel not found' });
    const nextStatus = req.body.status;
    if (!STATUSES.includes(parcel.status) || STATUSES.indexOf(nextStatus) !== STATUSES.indexOf(parcel.status) + 1) {
      return res.status(400).json({ error: 'Status must move forward by one step' });
    }
    const updated = await Parcel.findOneAndUpdate({ _id: parcel.id, status: parcel.status }, { status: nextStatus }, { returnDocument: 'after', runValidators: true });
    if (!updated) return res.status(409).json({ error: 'Parcel status changed; refresh and try again' });
    res.json(updated);
  } catch (error) { next(error); }
});
export default router;
