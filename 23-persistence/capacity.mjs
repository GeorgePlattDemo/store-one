import { readFileSync } from 'node:fs';

let cached;
export function defaultServiceCapacity() {
  if (cached) return structuredClone(cached);
  const doc = JSON.parse(readFileSync(new URL('../20-runtime/contracts/service-providers-v1.json', import.meta.url), 'utf8'));
  const slots = {};
  for (const provider of doc.providers) {
    slots[provider.providerId] = {};
    for (const [serviceId, count] of Object.entries(provider.capacity || {})) {
      const capacity = Number(count);
      slots[provider.providerId][serviceId] = { remaining: capacity, capacity };
    }
  }
  cached = slots;
  return structuredClone(slots);
}
