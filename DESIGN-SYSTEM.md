# Design system

One shared design system for User-1 and Store One. No page invents its own layout. Phone-first. Split view becomes a toggle on small screens, never literal two columns.

Tokens and components are defined once and reused. Status vocabulary is identical to [01-definitions/STATUS-AND-REFUSALS.md](01-definitions/STATUS-AND-REFUSALS.md).

## Tokens

- Spacing: 4 / 8 / 16 / 24 / 32 px.
- Type: system sans, 16 px base, 1.4 line height.
- Color: neutral background, primary action blue, refusal red, status chips with distinct but accessible colors.
- Radius: 6 px on cards and buttons.
- Focus: visible outline on all interactive elements.

## Working tokens (display pass)

These values are applied in the existing stylesheets. They are not a substitute for owner approval of a final palette. Contrast below is WCAG relative luminance, measured locally against the named pair.

| Token | Value | Pair checked | Ratio |
| --- | --- | --- | --- |
| Background | `#f7f5f2` | — | — |
| Ink | `#1c1917` | ink on background | 16.07 |
| Muted | `#3f3a34` | muted on background | 10.34 |
| Primary action | `#0b4f8a` | white on primary | 8.40 |
| Header | `#102e54` | white on header | 13.63 |
| Refusal | `#7f1d1d` on `#fdecec` | text on refusal background | 8.77 |
| Radius | 6 px | cards and buttons | — |
| Focus | 2 px solid `#0b4f8a`, 2 px offset | keyboard focus | — |
| Type | system sans, 16 px, line-height 1.4 | — | — |
| Space | 4 / 8 / 16 / 24 / 32 px | — | — |

Status chips use the words already on the screen. The seven campaign statuses are not renamed onto screens that still say Reported, Estimated, Dated, Conflicting, Owner checked, or Unknown.

Simulated and modeled labels are not reduced. The example “sim” mark is 13 px, up from 9 px. The Store yard badge still reads “Local simulation.”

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
