import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCharge } from './charge.js';

test('charge follows the specified base, weight, express multiplier, and rounding', () => {
  assert.equal(calculateCharge(2, 'standard'), 90);
  assert.equal(calculateCharge(2, 'express'), 135);
  assert.equal(calculateCharge(0.1, 'express'), 78);
});
