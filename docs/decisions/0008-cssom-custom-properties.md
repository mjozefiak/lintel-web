# ADR 0008: Exception to "no inline style attributes" for Hum's custom properties

Status: accepted, 2026-12-12. Basis: the redesign spec, "Hum and the sound band within the CSP", rule 2, which names Hum's four properties; owner decision 1 of 2026-12-12 (v7 is the accepted design, and it moves Hum this way); and the precedent of ADR 0001, finding 3. It answers open question 2 of `docs/redesign/GATE-G3b.md`. **Implemented** in step 1.6 of the [redesign spec](../specs/2026-12-12-site-redesign.md): `components/hum/engine.ts` sets the four properties and `tests/e2e/smoke.spec.ts` holds the allow-list. The other exception is Next's route announcer (ADR 0001, finding 3).

## Context

The repository rule is "no inline `style` attributes anywhere". v7 moves Hum's eyes, voice and blink timing by setting CSS custom properties from JavaScript. `element.style.setProperty` is CSSOM: CSP `style-src` does not govern it, so the site's `style-src 'self'` allows it. It does leave a `style` attribute in the live DOM, which the repository rule, and a test such as `tests/e2e/smoke.spec.ts:53`, forbid.

## Decision

This is an exception to the **repository rule**, not a change to the CSP. There is no `'unsafe-inline'`, no new source and no loosening under `BACKWARD_COMPATIBILITY.md` §4. As enforced today, the protected style rule is zero `style=` in served HTML (the test "covers every inline script with a CSP hash and has no inline style attributes" in `tests/e2e/seo.spec.ts`), and that does not change. Style set through CSSOM at run time is already exempt for the route announcer; this extends that class of exemption to Hum.

- **Served HTML stays at zero `style=` attributes.** That test keeps checking it.
- **The hydrated DOM may carry `style` only on Hum's SVG,** set through `style.setProperty` / `removeProperty`, and only for `--lx`, `--ly`, `--amp` and `--bd`. An empty `style` attribute left after removal is allowed. The browser test gets exactly this allow-list (step 1.6); the route announcer exception stays.
- Still forbidden: `style=""` in markup or strings of HTML, `setAttribute('style', …)`, `cssText`, injected `<style>` elements, and setting ordinary properties (such as `transform` or `animation-play-state`) from script.

## What v7 sets from JavaScript (checked 2026-12-12)

| Where                                                          | What                                   | In production                      |
| -------------------------------------------------------------- | -------------------------------------- | ---------------------------------- |
| `docs/redesign/mascot-v2/core.js:90-91`, `:94`, `:142`, `:154` | `--lx`, `--ly`, `--amp`, `--bd` on Hum | Allowed by this ADR                |
| `prototypes/v7/src/app.js:353-354` (`.fly`), `:358` (`.ptr`)   | `--fx0`…`--fy1`, `--cx`, `--cy`        | **Not allowed**, see below         |
| `prototypes/v7/src/app.js:522`, `style.css:536` (marquee)      | the class `stopped`                    | Already a class: no `style` is set |
| `prototypes/v7/src/app.js:297-298` (Hum's hops)                | Web Animations API                     | Leaves no `style` attribute        |
| `prototypes/v7/src/bands/band1.js`, `band5.js`                 | other custom properties                | Rejected variants, not ported      |

`GATE-G3b.md` listed the marquee's `animation-play-state` as one of the script-set styles. It has been a class since phase 3h.

## Consequences

- The hero demo (step 2.3) must move its flying label and pointer without custom properties on the element, for example with Web Animations transform keyframes and no `commitStyles()`. The spec's rule names only Hum's four properties.
- Widening the list needs a change to this ADR.

## Open questions

- If step 2.3 cannot port the two hero moves that way, should the allow-list also cover `.fly` and `.ptr`? Default: no.
