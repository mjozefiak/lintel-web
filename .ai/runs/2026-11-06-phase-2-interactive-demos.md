# Phase 2: interactive demos (spec 2.1-2.7)

Source doc: docs/specs/2026-11-06-landing-page.md

## Goal

Replace the placeholder boxes of Phase 1 with the real demos: the hero Notes window, the Record and Dictate
demos, the launcher panel and the files and clipboard tiles. No layout shift, no eager JS growth beyond the budget.

## Scope

- Islands: server-rendered final state (SEO, no-JS) plus a lazy client chunk per demo that takes over inside the same fixed box.
- Shared hooks: in-view, reduced motion, a cancellable and skippable `Timeline`.
- Pure logic with unit tests: notes reducer, launcher ranker and panel content, timeline.
- Accessibility: Skip/Replay controls (WCAG 2.2.2), live regions, shortcuts scoped to the demo, popover focus management.
- Non-goals: real app code, telemetry, new claims, Phase 3 content.

## Risks

- LCP headroom is about 150 ms: demo code must not load eagerly; the server-rendered window adds HTML and CSS.
- Eager JS is 132.9 KB gz of 150: only `LazyIsland` may join the page chunk.
- CSP: no inline `style` attributes, so every dynamic look is a class.

## Implementation Plan

### Phase 1: foundations

- 2.1 `LazyIsland`, in-view / reduced-motion hooks, `Timeline`, size-reservation CSS contract
- 2.2 `HeroField` and `lib/field` (already in Phase 1A; tests and reduced motion confirmed)

### Phase 2: demos

- 2.3 `NotesWindow` with a reducer (select note, comment, Revise, History + Compare, Hide content)
- 2.4 `RecordDemo` and `DictateDemo` on the shared timeline
- 2.5 `LauncherPanel`, `FilesTile`, `ClipboardTile` with `lib/ranker.ts`

### Phase 3: quality

- 2.6 Mobile layouts, cross-engine pass, forced colors, Polish at 320 px
- 2.7 Accessibility pass: controls, live regions, scoped shortcuts, focus management

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles.

### Phase 1: foundations

- [ ] 1.1 LazyIsland, hooks, Timeline, size contract
- [ ] 1.2 HeroField checks

### Phase 2: demos

- [ ] 2.1 NotesWindow and reducer
- [ ] 2.2 RecordDemo and DictateDemo
- [ ] 2.3 LauncherPanel, FilesTile, ClipboardTile, ranker

### Phase 3: quality

- [ ] 3.1 Mobile, cross-engine, forced colors, Polish at 320 px
- [ ] 3.2 Accessibility pass
