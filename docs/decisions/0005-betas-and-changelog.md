# ADR 0005: Beta releases are the release source; changelog from the release

Status: accepted. Steps 0.2 and 0.10 of the [redesign spec](../specs/2026-12-12-site-redesign.md) implement release selection and changelog data. Step 3.3 builds the page.

## Context

The first public builds are betas. The owner confirmed on 2026-12-12 that a published beta counts as shipped.

## Decision

- The download and the update feed come from the same release: the newest published GitHub release, including pre-releases and excluding drafts. `scripts/lib/releases.mjs` orders the fetched pages together by publication date (`chooseRelease`). That release must have its `.dmg`, `.dmg.sha256` and `appcast.xml`, all `uploaded`; if it has any of them but not all, a strict build fails with the release, the file and its state, and never falls back to an older release (a rule proposed, awaiting the owner (by the orchestrating agent, L0, on 2026-12-18), which would replace the owner decision of 2026-11-21 that let the feed fall back; that decision stays the protected rule until the owner answers, and the owner's answer either confirms the rule or reverts the commits that implement it). This holds for a release with none of the three files (an empty `assets` list, only `CHANGELOG.md`) too; only a list with no published release means no download and no feed.
- A build looks the releases up once: `scripts/lookup-release.mjs` runs before `next build`, makes every request the download and the feed need, and writes the git-ignored `.release/selection.json`, which `lib/release.ts` and `scripts/lib/appcast.mjs` only read, so both see the same release. The script loads `.env*` files as Next does; `postbuild` reads the shell environment only.
- The lookup checks the fields of the release list that it reads, before it chooses, and fails a strict build on a value GitHub does not send, so an older release never wins by accident (that would roll the download and the feed back). Every non-draft record must be rankable: `tag_name` a name, `published_at` exactly `YYYY-MM-DDTHH:MM:SSZ`. Drafts are skipped and are not read further. Only the release it chooses is read further: `tag_name` a version tag (`v1.2.3`, `v1.2.3-beta.1`), `prerelease` and a list of assets; the assets it uses (`*.dmg`, `*.dmg.sha256`, `appcast.xml`, `CHANGELOG.md`) a plain name, a `state` of `uploaded`, `open` or `starter`, and a whole `size`; the DMG, the checksum and the feed `uploaded` and with the URL `https://github.com/<repo>/releases/download/<tag>/<name>` (repository without regard to case, percent escapes decoded); and its `html_url` its page `https://github.com/<repo>/releases/tag/<tag>`. `digest` is optional and compared only when there is one. An older release is never read: a tag that is not a version tag only gets a message in the build log. Errors name the release and the field or file, and for an unfinished upload its state. The release has exactly one `.dmg` and one `.dmg.sha256`, and the downloaded `appcast.xml` is read (a copy, never changing the bytes: `scripts/lib/feed-check.mjs`) to check that it has one item for this release, with this release's DMG as the enclosure and the DMG's size as its length; a feed of another release, or one that cannot be read, stops the build. The checksum file is read by one parser (`scripts/lib/checksum.mjs`): the hash comes from the one entry for the exact DMG name, and a strict build fails when there is none, there are two, or a line is not `shasum` output.
- `postbuild` publishes the feed only next to the download the pages rendered. Each lookup writes a random build id; `lib/release.ts` appends the id, version and download URL it rendered to `.next/release-rendered.jsonl` (`next build` empties `.next` under a lock), and `postbuild` compares every line with the selection. A file replaced during the build (another build, `pnpm dev`), another version or URL, or a download on the snapshot while the selection names a release fails a strict build; without strict mode no `/appcast.xml` is written and a warning is printed.
- Both readers check the selection file field by field, the feed bytes against their recorded size and SHA-256. An invalid file counts as missing.
- A claim can be `shipped` when its feature is in a published release, betas included, **and** someone has checked it there (`verifiedIn`). Claims such as `no-bot` and `speakers` still need that check.
- A pre-release is labelled "Beta" in both locales. Step 0.10 ships the v7 default while Q2 remains open.
- The changelog uses the selected download release’s uploaded `CHANGELOG.md` asset. The parser emits headings, lists, bold, code, HTTPS links and plain text. An unreadable changelog yields an empty state and a warning, including in strict mode.

## Consequences

- `BACKWARD_COMPATIBILITY.md` §2 records the download and feed relationship and the changelog asset. The download expects one `*.dmg` and one `*.dmg.sha256`, matched by pattern. A missing checksum hides the SHA line.
- This replaces the ADR number "0003" that `SHAPE-v6.md:489` gave this decision.

## Open questions

- **Q2.** Confirm the Beta label and choose which release to offer once a stable version exists. The site currently offers the newest published release with an uploaded DMG. Offering stable downloads alongside a newer beta feed changes the protected rule in BC §2 and needs an owner decision.
- **Q1** (does the "official release" of the launch have to be stable?) is in [ADR 0010](0010-shown-as-available-and-launch-gate.md).
