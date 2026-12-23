// Explicit simulated service withdrawal. No capability or price is added.
// The requester cannot enable this policy in the job payload.
import { readFileSync } from 'node:fs';
import { evaluate } from './wood.mjs';
console.log(JSON.stringify(await evaluate(JSON.parse(readFileSync(0, 'utf8')), { cutOnly: true })));
