# Public transaction views (Increment 44)

Static HTML demonstration of **one** customer job evaluated by independent Stores.

## Open

1. From `20-runtime/`: `npm run generate` (builds catalog if needed)
2. `npm run build:views` (asks Stores via System consumer, writes `transaction.json`)
3. Open `public/index.html` in a browser (or serve the `public/` folder)

If `transaction.json` is missing, the page still loads the committed `demo-transaction.json` fixture.

## Three views

| Tab | Audience |
|---|---|
| Customer | What was defined; each yard’s status and price if SUPPORTABLE |
| Store | Lines, capacity minutes, refuse codes, hashes |
| Research | Full job + attributed answers + `NO_MERGE_NO_AVERAGE` policy |

## Authority banners

- MODELED prices  
- Simulated suppliers  
- Live AI disabled  
- No production or payment authority  

See `docs/PUBLIC-VIEWS.md`.
