export function calculateCharge(weightKg, serviceType) {
  return Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1));
}
