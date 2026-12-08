import { config } from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import Customer from './models/Customer.js';

config({ path: new URL('../.env', import.meta.url), override: true, quiet: true });
const base = `http://localhost:${process.env.PORT || 5000}/api`;
const unique = Date.now();
const password = `Practice-${unique}!`;
let customerToken;
let agentToken;

async function call(path, method = 'GET', body, token) {
  const started = performance.now();
  const response = await fetch(base + path, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json();
  return { status: response.status, data, cache: response.headers.get('x-cache'), ms: Math.round(performance.now() - started) };
}
function expect(result, status, label) {
  if (result.status !== status) throw new Error(`${label}: expected ${status}, got ${result.status}: ${JSON.stringify(result.data)}`);
  console.log(`${label}: ${status} (${result.ms} ms)`);
  return result.data;
}

try {
  const customerEmail = `customer-${unique}@example.com`;
  expect(await call('/auth/register', 'POST', { name: 'Practice Customer', email: customerEmail, password, phone: '9999999999', role: 'agent' }), 201, 'Register customer');
  const login = expect(await call('/auth/login', 'POST', { email: customerEmail, password }), 200, 'Customer login');
  if (login.customer.role !== 'customer') throw new Error('Registration accepted an unauthorized role');
  customerToken = login.token;

  const miss = await call('/hubs');
  const hit = await call('/hubs');
  expect(miss, 200, 'Hubs first GET'); expect(hit, 200, 'Hubs second GET');
  console.log(`X-Cache: ${miss.cache} -> ${hit.cache}`);
  if (hit.cache !== 'HIT') throw new Error('Expected cache HIT');
  const hub = miss.data.find(item => item.isOperational);
  const bad = await call('/parcels', 'POST', { originHubId: hub._id, destinationCity: '', weightKg: 2, serviceType: 'express' }, customerToken);
  expect(bad, 400, 'Invalid booking');
  const parcel = expect(await call('/parcels', 'POST', { originHubId: hub._id, destinationCity: 'Surat', weightKg: 2, serviceType: 'express', charge: 1 }, customerToken), 201, 'Book express parcel');
  if (parcel.charge !== 135) throw new Error(`Server charge is ${parcel.charge}, expected 135`);
  const listed = expect(await call('/parcels/my', 'GET', undefined, customerToken), 200, 'My parcels');
  if (!listed.some(item => item._id === parcel._id)) throw new Error('Booked parcel missing from My Parcels');

  let connected = false;
  for (let attempt = 1; attempt <= 4 && !connected; attempt++) {
    try { await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 }); connected = true; }
    catch (error) { if (attempt === 4) throw error; await new Promise(resolve => setTimeout(resolve, 1000)); }
  }
  const agentEmail = `agent-${unique}@example.com`;
  await Customer.create({ name: 'Practice Agent', email: agentEmail, phone: '9999999998', password: await bcrypt.hash(password, 12), role: 'agent' });
  const agentLogin = expect(await call('/auth/login', 'POST', { email: agentEmail, password }), 200, 'Agent login');
  agentToken = agentLogin.token;
  expect(await call(`/parcels/${parcel._id}/status`, 'PATCH', { status: 'delivered' }, agentToken), 400, 'Reject skipped status');
  expect(await call(`/parcels/${parcel._id}/status`, 'PATCH', { status: 'in-transit' }, agentToken), 200, 'Advance status');
  expect(await call(`/parcels/${parcel._id}/cancel`, 'PATCH', {}, customerToken), 400, 'Reject late cancellation');
  expect(await call(`/hubs/${hub._id}`, 'PATCH', { isOperational: false }, customerToken), 403, 'Reject customer hub update');
  expect(await call(`/hubs/${hub._id}`, 'PATCH', { isOperational: true }, agentToken), 200, 'Agent hub update');
  const afterChange = await call('/hubs');
  expect(afterChange, 200, 'Hubs after invalidation');
  if (afterChange.cache !== 'MISS') throw new Error(`Expected MISS after update, got ${afterChange.cache}`);
  const timings = [];
  for (let i = 0; i < 3; i++) {
    expect(await call(`/hubs/${hub._id}`, 'PATCH', { isOperational: true }, agentToken), 200, `Invalidate cache ${i + 1}`);
    const measuredMiss = await call('/hubs');
    const measuredHit = await call('/hubs');
    if (measuredMiss.cache !== 'MISS' || measuredHit.cache !== 'HIT') throw new Error('Cache timing sample did not show MISS then HIT');
    timings.push({ miss: measuredMiss.ms, hit: measuredHit.ms });
  }
  console.log('CACHE_TIMINGS', JSON.stringify(timings));
  console.log('CACHE_AVERAGES', JSON.stringify({ miss: Math.round(timings.reduce((sum, row) => sum + row.miss, 0) / 3), hit: Math.round(timings.reduce((sum, row) => sum + row.hit, 0) / 3) }));
  console.log('All live API checks passed.');
} finally {
  await mongoose.disconnect();
}
