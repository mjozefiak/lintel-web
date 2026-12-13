# Media left out of the repository

The redesign documents were written with screenshots and screen recordings of competitor pages and
of the design prototypes. Those files are not in the repository. They stay in its history at commit
`30087cd0aec78e1a58134d479268e879bbcc3a29`:

```sh
git show 30087cd0aec78e1a58134d479268e879bbcc3a29:docs/research/2026-12-redesign/screens/aqua-desktop.png
```

The commit is reachable from `feat/redesign-stage-1`. A squash merge, as `SDLC.md` describes, drops
that history on `main`, so treat this as a pointer to the last commit that had the files, not as
permanent storage.

## What was left out

- **Every WebM recording under `docs/`** (42 files). The largest were
  `docs/redesign/prototypes/v7/screens/video-mobile-{light,dark}.webm`, 13 MB each.
- **`docs/research/2026-12-redesign/screens/`** (27 full-page PNG screenshots) and
  **`docs/research/2026-12-redesign/motion/`** (JPG frames, WebM recordings and the `*-info.json`
  capture metadata): screenshots and recordings of other companies' pages, Otter, Granola,
  Fireflies, Raycast, Wispr Flow, GitHub, Linear and Angular among them. Several show people's
  photos and testimonials.
- **The `screens/` folders of the rejected prototypes** `docs/redesign/prototypes/{v6a,v6b,v6c,v7b}/`
  (71 PNG files): they document variants that were not chosen.

Kept: everything else in `docs/redesign/prototypes/v7/` (its PNG stills and all source files),
the mascot v2 stills and metadata, and every document. The removed research note `mascots-part-a.md`
is kept as `docs/research/2026-12-redesign/F-mascots-part-a.md`. The research notes name the sites;
the captured addresses are listed below.

## Source addresses

From the `url` field of the removed `*-info.json` capture metadata:

- https://angular.dev
- https://github.com
- https://github.com/this-page-does-not-exist-lintel-research (a deliberate 404)
- https://github.com/features/copilot
- https://linear.app
- https://www.raycast.com
- https://wisprflow.ai

## Why

- **Size.** `docs/` was about 222 MB in the working tree and is about 42 MB now. Every clone,
  worktree and CI checkout carried the recordings.
- **Other companies' pages must not be republished.** This repository has an MIT `LICENSE` and is
  private only until launch. Redistributing full-page captures of other sites, including third
  party photos and testimonials, is not ours to license. Removing the files from `main` keeps that
  material out of a repository that later becomes public.
- **Rejected variants do not need their screenshots in `main`.** The chosen design is v7.

## Broken references

A few kept documents and scripts still name a removed file in plain prose, for example
`docs/redesign/mascot-v2/README.md` and `docs/redesign/GATE-G3.md`; no Markdown link or
`<img>`/`<video>` reference points at a removed file. Read those names as references to the commit
above.
