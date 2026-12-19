# Real release assets

`appcast.xml` and `Lintel.dmg.sha256` of the published releases `v0.1.0-beta.1` and
`v0.1.0-beta.2` of `mjozefiak/lintel`, copied byte for byte (checked against the digests GitHub
reports). `tests/unit/feed-releases.test.ts` pins their SHA-256 values: the update feed of these
releases must never change by a byte on its way through the build. Do not reformat these files.
