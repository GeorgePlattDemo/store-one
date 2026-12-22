# Design system

One shared design system for User-1 and Store One. No page invents its own layout. Phone-first. Split view becomes a toggle on small screens, never literal two columns.

Tokens and components are defined once and reused. Status vocabulary is identical to [01-definitions/STATUS-AND-REFUSALS.md](01-definitions/STATUS-AND-REFUSALS.md).

## Tokens

- Spacing: 4 / 8 / 16 / 24 / 32 px.
- Type: system sans, 16 px base, 1.4 line height.
- Color: neutral background, primary action blue, refusal red, status chips with distinct but accessible colors.
- Radius: 6 px on cards and buttons.
- Focus: visible outline on all interactive elements.

## Header / nav

User-1: Home / Projects / Record / Helper

Store One: Yard / Inventory / Capabilities / Answers

Same height, same active state, same mobile collapse.

## Project / job card

Shared card: title, status chip (one of the seven statuses), short summary, last-updated, action button (primary or secondary).

## Status bar

Horizontal chips showing current status of the active item. Unresolved is always visible when present.

## Progress indicator

Used in selective intake and multi-step flows. Shows step n of m, percent, and remaining questions. Skippable items are marked.

## Refusal block

Always three parts:
1. Reason code (monospace).
2. Human-readable explanation.
3. What would change the answer.

Never a success-only path. Every flow that can refuse shows the block.

## Empty / unknown state

Explicit message: “Unknown — empty means the answer has not been supplied.” No default values. Source disagreements listed when present.

## Rendered examples

Rendered HTML examples of each component are under development. Current demonstration surfaces use modeled/simulated data only and do not yet implement this exact component set.

TODO: Produce static HTML examples of the card, status bar, progress, refusal block, and empty state that can be opened locally and verified against the tokens above. Missing evidence: final color tokens and component markup approved by owner.

Phone-first verified by inspection of existing surfaces; full component library not yet extracted.
