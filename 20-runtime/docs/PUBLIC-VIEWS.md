# Public transaction views (Increment 44)

**Status:** Demonstration only. No live yard. No payment. No cut authority.

## Purpose

Make one attributed Store transaction visible without building a full System product UI.

## Data path

```
job (fixture)
  → SystemStoreConsumer.askAll
  → presentAttributedAnswers
  → public/transaction.json
  → public/index.html (Customer | Store | Research)
```

Committed `demo-transaction.json` is a frozen MODELED snapshot for offline viewing. Prefer regenerating with `npm run build:views` after `npm run generate`.

## Rules preserved

- Multi-yard answers stay separate (no average, no combined total)
- Refuse codes remain first-class
- Customer view does not require reading research material to understand status

## Out of scope

Auth, accounts, write-back, live inventory feeds, GitHub Pages deploy automation (optional later).
