# Tlachia — Design

> *Tlachia* (náhuatl): "mirar, observar". The product lets anyone **see** the full life of a cut of beef and **prove** it.

## Principles
1. **Precision over decoration.** Every pixel aligns to a 4 px grid; numbers are `tabular-nums`; hashes are mono.
2. **Proof is visible.** Chain state (pending → anchored) is always one glance away: a dot, a hash, a link to the explorer.
3. **One primary action per screen.** Gold is reserved for it.
4. **Motion explains causality.** Events *drop* into the timeline, stages *advance*, hashes *settle*. `transform`/`opacity` only; `prefers-reduced-motion` disables all of it.

## Personalities
| | Premium (landing, public trace) | Corporate (panel) |
|---|---|---|
| Surface | Obsidian `--background`, WebGL topographic field shader, chain of glass blocks | Zinc canvas inset inside the shell |
| Motion | Scroll reveals, shader time, parallax | Micro-interactions only |
| Type | Display 56–72 px, tight tracking | 13–14 px UI, 20–24 px headings |

Never cross the border: no shader or scroll reveals inside the panel.

## Tokens (oklch, `src/styles/globals.css`)
- Neutrals: zinc scale. Dark is the default theme; light is supported.
- `--primary`: wheat gold `oklch(0.80 0.16 88)` (legacy brand `#DFB600`).
- Stage hues (`--stage-*`) for the journey rail: registration, breeding, transport, slaughter, processing, retail, sold.
- Status: `--success` anchored · `--warning` pending / compliance flag · `--destructive` failed / rule violation.
- Radius 10 px (`--radius`), hairline borders `1px` at 8–10 % foreground.

## Type
Geist Sans for UI, Geist Mono for ear tags, hashes, codes, units.

## Components
- **Shell**: inset sidebar (collapsible, cookie `sidebar_state`) → thin header (h-10, breadcrumb) → single scroll surface.
- **Data views**: toolbar (search + filters left, CTA right) → full-bleed table (desktop) / cards (mobile) → pagination 10/25/50/100.
- **Journey rail**: 6 stage nodes joined by a line that fills to the current stage.
- **Event composer**: module tabs → event type list → dynamic form generated from `src/lib/trace/forms.ts`; preview of next stage + compliance flags before submit.
- **Hash chip**: `0x1a2b…9f` mono, copy on click, anchor dot.
