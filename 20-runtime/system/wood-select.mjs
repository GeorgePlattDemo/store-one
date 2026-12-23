// Store-selected edition. A job cannot change the yard policy.
import { readFileSync } from 'node:fs';
import { evaluate } from './wood.mjs';
console.log(JSON.stringify(await evaluate(JSON.parse(readFileSync(0, 'utf8')), { selectStock: true })));
