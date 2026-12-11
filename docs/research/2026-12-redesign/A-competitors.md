# A. Competitor website analysis (dictation, meeting notes, launchers)

Date: 2026-12-11. Scope: homepages of 9 sites. Scope is research only; no repo code was changed.

**Method.** Playwright 1.65 with Chrome for Testing (desktop 1440x900, mobile 390x844 @2x, cookie banners dismissed where possible, slow scroll to trigger lazy content). Lighthouse 13.8.0 (headless Chrome 143, simulated throttling, default mobile preset and `--preset=desktop`), one run per cell, run from a laptop on a home connection. Crawl files fetched with `curl` using a browser UA. Sites visited: Wispr Flow, Circleback, Fireflies, Granola, Superwhisper, Raycast, Otter, Aqua Voice, MacWhisper.

**Reading conventions.** "Measured" means a number or string I captured in this session. "Opinion" is my judgement and is labelled as such.

**Caveats.**

- Lighthouse is a single run per cell. Scores vary by roughly ±5 on Performance, so treat the Performance numbers as indicative only. Accessibility, Best Practices and SEO are deterministic enough to compare.
- Full-page screenshots miss some scroll-reveal sections. Wispr's screenshot shows large blank cream areas for this reason. The section lists below come from DOM headings, not only from screenshots.
- FAQ and pricing presence for a few sites is inferred from DOM text plus JSON-LD, not from a manual page read. Those cells are marked `~`.

Screenshots are in `docs/research/2026-12-redesign/screens/`, named `<site>-desktop.png`, `<site>-mobile.png` and `<site>-desktop-fold.png`.

---

## 1. Measured results

### 1.1 Lighthouse (homepage; P = Performance, A = Accessibility, BP = Best Practices, S = SEO)

| Site             | Mobile P/A/BP/S     | Desktop P/A/BP/S    | Mobile LCP / TBT | Page weight (mobile run) |
| ---------------- | ------------------- | ------------------- | ---------------- | ------------------------ |
| wisprflow.ai     | 45 / 88 / 96 / 92   | 92 / 84 / 96 / 92   | 4.2 s / 1506 ms  | 4.9 MB                   |
| circleback.ai    | 63 / 88 / 100 / 92  | 78 / 88 / 96 / 92   | 1.8 s / 3085 ms  | 3.9 MB                   |
| fireflies.ai     | 69 / 96 / 100 / 100 | 97 / 96 / 100 / 100 | 2.7 s / 1346 ms  | 0.9 MB                   |
| granola.ai       | 77 / 96 / 100 / 100 | 93 / 96 / 100 / 100 | 2.2 s / 523 ms   | 1.3 MB                   |
| superwhisper.com | 50 / 91 / 73 / 100  | 89 / 81 / 73 / 92   | 8.7 s / 869 ms   | 2.4 MB                   |
| raycast.com      | 61 / 89 / 100 / 92  | 86 / 90 / 100 / 92  | 9.1 s / 253 ms   | 5.4 MB                   |
| otter.ai         | 71 / 91 / 100 / 92  | 81 / 88 / 100 / 92  | 3.7 s / 353 ms   | 7.9 MB                   |
| aquavoice.com    | 50 / 97 / 100 / 100 | 98 / 97 / 100 / 100 | 4.6 s / 1978 ms  | 1.2 MB                   |
| macwhisper.com   | 32 / 89 / 100 / 100 | 79 / 89 / 100 / 100 | 7.1 s / 3781 ms  | 2.4 MB                   |

CLS was 0 to 0.022 everywhere. Raw JSON is not committed; it lives in the scratch dir used for this run.

**Headline finding (measured).** None of the 9 sites scores 100 in all four categories, on either form factor. The best row is Aqua Voice desktop (98/97/100/100). Only 3 of the 9 sites reach Accessibility >= 96 (Fireflies, Granola, Aqua; 6 of 18 runs). Mobile Performance is below 80 on every single site; the median is 61. The competitors are heavy (1 to 8 MB) and JS-bound (TBT 0.3 to 3.8 s). A static, near-zero-JS Lintel page can credibly beat all of them on Lighthouse.

### 1.2 Machine-readability (robots.txt, llms.txt, JSON-LD)

| Site         | robots.txt                                        | llms.txt                                                            | llms-full.txt                                                       | JSON-LD types on homepage                                                                   | AI-bot rules in robots |
| ------------ | ------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------- |
| Wispr Flow   | `User-agent: *` `Disallow:` (allow all) + sitemap | yes, 5 KB, H1 + blockquote summary                                  | yes, 13 KB                                                          | Organization                                                                                | none                   |
| Circleback   | Allow all, disallows app paths + 2 sitemaps       | yes, 29 KB                                                          | 404                                                                 | Organization, WebSite, SoftwareApplication (offers), FAQPage                                | none                   |
| Fireflies    | Allow all, 3 disallows                            | yes, 15 KB, says "generated from the CMS"                           | yes, 3.1 MB                                                         | Organization only                                                                           | none                   |
| Granola      | `User-Agent: *` + sitemap                         | yes, 10 KB, includes founded date, HQ                               | 404                                                                 | Organization, WebSite, SoftwareApplication (aggregateRating 4.96 / 14,809, offers), FAQPage | none                   |
| Superwhisper | Allow all + sitemap                               | yes, 18 KB                                                          | yes, 6 KB                                                           | Organization, SoftwareApplication (offers), WebSite, FAQPage                                | none                   |
| Raycast      | Allow all, some disallows, 2 sitemaps             | yes, 33 KB, `text/markdown`, links point at `.md` versions of pages | yes, 668 KB, `text/markdown`                                        | Organization, WebSite                                                                       | none                   |
| Otter        | Allow all + app-path disallows                    | yes, 4 KB                                                           | returns `text/html` 511 KB (likely a SPA fallback, not a real file) | **none**                                                                                    | none                   |
| Aqua Voice   | Allow all, `Disallow: /design` + sitemap + RSS    | yes, 42 KB                                                          | 404                                                                 | Organization, WebSite, SoftwareApplication (offers)                                         | none                   |
| MacWhisper   | Allow all + sitemap                               | **404**                                                             | 404                                                                 | **none** (and no og:image)                                                                  | none                   |

Measured takeaways:

- 8 of 9 publish `llms.txt`. Nobody blocks AI crawlers by name. Nobody uses Content-Signal directives.
- Schema is thin. Only Circleback, Granola and Superwhisper combine `SoftwareApplication` and `FAQPage`. Only Granola publishes `aggregateRating`. The big names (Fireflies, Otter, Wispr) ship little or no structured data.
- Raycast's `llms.txt` format (Markdown twins of every page, `.md` URLs) is the most agent-friendly I found.
- `llms.txt` is a convention, not a standard that I have verified any major assistant consumes. Treat it as cheap insurance, not a ranking lever (opinion).

---

## 2. Per-site analysis

### 2.1 Wispr Flow (dictation, cross-platform)

- **Visual (measured/observed).** Cream `rgb(255,255,235)` background, near-black text, dark-green bands, lavender CTA with a thick dark outline. Type: EB Garamond (display, with an italic "just speak.") plus Figtree. Pill nav with a Dictation/Notetaker toggle. Motion: text on a curved path animates around the hero, a waveform pill, a "keyboard 45 wpm vs Flow 220 wpm" comparison. 4 Lottie nodes, 1 canvas, 1 iframe, 77 images.
- **Mascot/illustration.** None. Editorial typography is the brand.
- **Structure (H2 order).** Announcement bar, nav, hero ("Don't type, just speak.") + single CTA, logo strip ("Used by professionals at"), "4x faster than typing", "Speak at the speed you think, in every app", "Built around how you work", "Your voice stays yours." (privacy, "Powered by Canto-2"), testimonials ("From the first people to use it."), "Good questions." (FAQ), use-case grid, closing CTA ("You have a way with words. Now, two.").
- **Trust.** SOC 2 Type II, ISO 27001, HIPAA-ready with BAA, "your data is never sold; you choose whether data is used to improve Flow". Privacy is a mid-page section, not the hero.
- **Nav.** Dictation, Notetaker, Business, Pricing, Lab, one CTA "Get started on macOS".
- **Interactive demo.** Hero text-on-path animation and the speed comparison. Both are decorative, not usable.
- **Perf.** Mobile P45, TBT 1.5 s, 4.9 MB.

### 2.2 Circleback (meeting notes)

- **Visual.** Pale sky-blue gradient, black heavy grotesque (Plus Jakarta Sans), a single orange-red pill CTA. Large product screenshot directly under the hero. Light and airy.
- **Mascot.** None.
- **Structure.** Nav (Desktop, Mobile, Pricing, Log in, Sign up), "New: Live transcript" badge, H1 "Unforgettable meeting notes", one-liner, mini proof row ("500+ testimonials", "Backed by Y Combinator", TechCrunch), CTA "Get Circleback free", product UI screenshot, "Get the most out of every meeting", "Private and secure", "Connected to the rest of your work" (integrations), "What customers say", "Common questions", closing CTA.
- **Trust.** "Private and secure" section that sends users to a separate `security.circleback.ai` site. Claims stay generic.
- **Interactive.** Large screenshot with tabs (Notes/Transcript). Not a true demo.
- **Perf.** Mobile TBT 3.1 s (the worst JS cost among meeting tools), 3.9 MB, 100 images.

### 2.3 Fireflies (meeting AI, enterprise)

- **Visual.** Deep navy-to-purple night-sky gradient with stars, purple CTAs, DM Sans + Inter. Dark theme throughout.
- **Mascot (the only one in this set).** "Fred", a 3D-rendered purple robot with antennae, big visor eyes and a notebook. The H1 is "Meet Fred, Your AI Teammate For Tasks" with a Fred avatar inline. Fred appears in the hero, sections are titled "Fred Remembers", "Fred Finds Answers", "Fred Handles What's Next", "One Fred. Many Roles." He is also the product's name for its agent. This is a character used as the product persona, not decoration.
- **Structure.** Promo bar, mega-nav (Product, Solutions, Integration, Resources, Enterprise, Pricing, Login, Request Demo, Get Started), hero + two CTAs (primary + Request Demo), integration icon orbit around Fred, "Used across 1 million+ companies" logos, 3 feature sections, "Talk To Fred Wherever You Work", "Works With The Tools You Already Use", "Enterprise-Grade Security" (SOC 2 Type II, GDPR), "Trusted By Teams Everywhere", FAQ, closing CTA, large footer.
- **Perf.** Best desktop P (97) among the heavy sites, mobile P69 with only 0.9 MB. Accessibility 96, SEO 100.

### 2.4 Granola (AI notepad)

- **Visual.** White page, near-black text, olive/lime accent button. Serif display (Melange) with a grotesk (Quadrant). Hero shows a realistic app window on a halftone/collage backdrop, with a live "Enhancing notes" micro-animation.
- **Mascot.** None. Collage and halftone textures give it character.
- **Structure.** Nav (Features, Enterprise, Pricing, Blog, Careers, Talk to sales, Download), "New" pill, H1 "The AI notepad for back-to-back meetings", subhead "Notes, actions and memory. Without a meeting bot.", CTA "Download for free", platform line, "Effortless notes, enhanced instantly.", "Helping busy people through busy days" (customer logos/stories), "Perfect meeting memory", "Works everywhere you do", "Use your meeting notes anywhere" (MCP), "Private by default, ready to share", FAQ, "Unlimited meeting notes for free", closing CTA.
- **Trust.** The strongest differentiator in the set: "without a meeting bot" in the hero, and "Private by default" as a heading, SOC 2 Type II and GDPR. 4.96 / 14,809 aggregateRating in JSON-LD.
- **Perf.** Best balanced scores (mobile 77/96/100/100, desktop 93/96/100/100).

### 2.5 Superwhisper (dictation, Mac-first)

- **Visual.** Full-bleed photographic hero (a face in profile, sky gradient), with a day/dusk/night theme toggle in the corner. White type, Inter. Very sparse hero: H1 "Just speak. Write faster." + two download buttons (Mac, Windows).
- **Mascot.** None; photo and theme toggle only.
- **Structure.** Short nav (Home, Meetings, Blog, Docs, Pricing, Download), hero, "Turn your voice into polished text", "Used by those who move fast", a "Play Demo" video, "Communication isn't one-size-fits-all" (modes), "Also available on mobile", pricing with a Yearly toggle (2 months free), FAQ, and a deep footer with Compare, Claude Code, OpenCode, Codex, Grok landing pages.
- **Trust.** "Offline or in the cloud" and "cloud and on-device" models are mentioned in meta and llms.txt, but the homepage body has no dedicated privacy section in the text I captured.
- **Perf.** Mobile LCP 8.7 s and Best Practices 73 (both measured) are the worst in the set; likely the hero media and third-party scripts.

### 2.6 Raycast (launcher; closest product category to Lintel)

- **Visual.** Near-black `#07080a`, white text, an animated red/pink/teal diagonal-ray hero, Inter plus GeistMono for small captions. Pill nav with a floating bar and a white "Download" button.
- **Mascot.** None; abstract hero art. (Raycast's brand character set is outside this homepage.)
- **Structure.** Nav (Store, Pro, AI, iOS, Windows, Teams, Enterprise, Blog, Pricing, Log in, Download), hero "Your shortcut to everything." + "Download for Mac" + requirement line + "Install via Homebrew | Download V1", "Take shortcuts, not detours.", "It's not about saving time.", "There's an extension for that." (Store), "Meet your new virtual assistant" (AI), "Built for professionals like you.", "Don't repeat yourself." (snippets), "Task list", "Stay in the loop.", closing "Take the short way."
- **Notable.** Hero states system requirements honestly ("macOS Tahoe and Apple Silicon required") and offers Homebrew. That is a developer-trust move. Mono font for meta text.
- **Perf.** Mobile LCP 9.1 s, 5.4 MB: the hero art is heavy.

### 2.7 Otter (meeting notes, enterprise)

- **Visual.** White, blue CTAs, Circular typeface, thin-weight large headings. Autoplaying product video in the hero, with a testimonial quote under the CTAs.
- **Mascot.** None.
- **Structure.** Announcement bar, nav (Use Cases, Resources, Download, Enterprise, Pricing, Schedule demo, Log in, Start for free), hero with a quote by a named VP of Sales, "Before, during, and after every meeting.", "Whatever you do, Otter works for you" (by role), integrations, cookie banner (Cookies Preference / Privacy Preference Center present in DOM).
- **Trust.** Enterprise controls are mentioned generically ("security, governance, and compliance controls enterprises expect"); MCP Server for ChatGPT/Claude access is a notable agent-era hook.
- **Perf.** 7.9 MB mobile and 12.8 MB desktop. Has no JSON-LD at all (measured).

### 2.8 Aqua Voice (dictation)

- **Visual.** Frosted pale-blue gradient with soft wave shapes, a rounded-corner window frame around the whole page, blue glossy pill CTA. Inter Display and Geist.
- **Mascot.** None.
- **Structure.** Nav (Features, Notetaker, Platforms, Resources, Start free on Mac), H1 "Speak into your apps.", subhead "Hold a key and talk. Aqua takes out the ums and types where your cursor is.", CTA, **third-party proof line "#1 of 14 dictation apps on Voice Arena"**, a live-looking Mac window demo, "The #1 dictation app in the world.", "If you can place a cursor in it, you can dictate into it.", "Capture the meeting and let your agent do the work.", "People use Aqua for their most important work.", "What reviewers say.", "Privacy and security.", footer. Cookiebot consent banner covers the fold (a Lighthouse and UX cost).
- **Perf.** Desktop 98/97/100/100, nearly a clean sweep. Mobile TBT 2 s drops it to 50.

### 2.9 MacWhisper (local transcription, Mac)

- **Visual.** White, oversized black bold sans, a blue highlighted word ("transcribe") in the H1, a floating MacBook mock-up surrounded by tilted file-type icons (Lecture, Podcast, Interview, Voice Memos). Friendly, tactile. Black Friday banner.
- **Mascot.** None; the app icon (a blue microphone) and the file icons act as the mascot-ish layer.
- **Structure.** Banner, nav (Pricing, Documentation, Try for free, Buy now), H1, MacBook demo, "Transcribe any file. Just drag and drop.", "High quality transcription with no effort.", private files, "Level up your transcriptions with AI.", "MacWhisper 11 brings a friendly redesign...", "Featured in Apple Keynotes" (a social proof item with real weight), a press quote, pricing.
- **Trust.** Privacy is the core pitch: "We use local models to transcribe your files", "Built for privacy from the ground up", "No bots joining." The most direct local-first messaging in the set.
- **Gaps.** No `llms.txt`, no JSON-LD, no og:image (all measured), and the worst mobile Performance (32). Great product story, weak machine-readability.

---

## 3. Comparison table

| Site         | Palette / mode                  | Display type        | Hero pattern                                | Primary CTA                         | Social proof in/near hero                    | Pricing on home            | FAQ                    | Mascot                   | Privacy treatment                          |
| ------------ | ------------------------------- | ------------------- | ------------------------------------------- | ----------------------------------- | -------------------------------------------- | -------------------------- | ---------------------- | ------------------------ | ------------------------------------------ |
| Wispr Flow   | Cream + deep green, light       | Serif (EB Garamond) | Outcome headline + animated text path       | Get started on macOS                | Logo strip right below                       | no (nav link)              | yes, "Good questions." | no                       | mid-page section + SOC 2 / ISO / HIPAA     |
| Circleback   | Sky gradient, light             | Heavy grotesk       | Outcome + one-liner + proof row + UI shot   | Get Circleback free                 | "500+ testimonials", YC, TechCrunch          | no                         | yes                    | no                       | section, links to a separate security site |
| Fireflies    | Navy/purple night, dark         | DM Sans             | Character-led headline + integration orbit  | Get Started For Free + Request Demo | "1 million+ companies" logos                 | no                         | yes                    | **yes (Fred, 3D robot)** | enterprise section (SOC 2, GDPR)           |
| Granola      | White + lime/olive, light       | Serif (Melange)     | Category headline + "without a meeting bot" | Download for free                   | customer stories; 4.96 rating in schema only | no                         | yes                    | no                       | "Private by default" + SOC 2, GDPR         |
| Superwhisper | Photo + sky gradient, themeable | Inter               | Two-line headline + 2 downloads             | Download for Mac / Windows          | "Used by those who move fast"                | yes, Monthly/Yearly toggle | yes (~)                | no                       | thin on the home page                      |
| Raycast      | Near-black, dark                | Inter + mono        | Brand statement over animated art           | Download for Mac                    | none above the fold                          | no                         | ~                      | no                       | requirements stated; little privacy copy   |
| Otter        | White + blue, light             | Circular            | Headline + video + named quote              | Start for free + Schedule demo      | named VP quote in hero                       | no                         | no                     | no                       | generic enterprise line                    |
| Aqua Voice   | Frosted blue, light             | Inter Display       | Imperative headline + live window           | Start free on Mac                   | "#1 of 14 on Voice Arena"                    | no                         | yes (~)                | no                       | dedicated "Privacy and security" section   |
| MacWhisper   | White + blue accent, light      | Heavy sans          | Headline + device mock-up                   | Try for free / Buy now              | "Featured in Apple Keynotes"                 | link in nav                | yes (~)                | no                       | the core pitch: local models               |

Patterns visible across the set (measured from the table):

- Most lead with one dominant primary CTA, and 5 of 9 name the platform in it ("Get started on macOS", "Download for Mac", "Start free on Mac"). Fireflies and Otter pair it with a demo/sales CTA.
- 6 of 9 are light themes (Wispr, Circleback, Granola, Otter, Aqua, MacWhisper), 2 are dark (Fireflies, Raycast), and Superwhisper is a photo/gradient hero with a user theme switch.
- Only 1 of 9 uses a mascot (Fireflies' Fred). None of the 4 Mac-native indie-style products (Superwhisper, MacWhisper, Raycast, Aqua) has a character on the homepage.
- Social proof (logos, quotes, rankings, press) sits in or directly under the hero on most of them (Wispr, Circleback, Fireflies, Otter, Aqua, MacWhisper at or near the fold; Granola and Raycast later).
- Every site shows a product UI representation in or right below the fold (screenshot, video or mock-up), except Superwhisper (photo hero first, demo video lower).

---

## 4. Synthesized "best structure" for a landing page

This is opinion, built from the strongest elements above, ordered for both humans and for an agent that reads the page text top to bottom.

1. **Nav (minimal, 4 to 5 links).** Product, Pricing, Docs/Privacy, language switch, plus one download CTA. Superwhisper and Circleback show that short navs convert better than Fireflies-style mega menus for a single-product, single-platform app.
2. **Hero.** One-sentence outcome H1, one concrete subhead that names the category and the constraint ("Mac app: launcher, dictation, meeting notes, notes. Runs on your Mac."), one primary CTA with platform and price ("Download for Mac, free"), one secondary link (How it works). A requirements line under the CTA (macOS version, Apple Silicon, Homebrew) copies Raycast's honest pattern.
3. **Product proof directly under the hero.** A real, prerendered product UI in its final state (Granola, Circleback, Aqua do this). It must be a fixed-size box so there is no layout shift.
4. **Trust strip.** Honest, verifiable items only: local-first, no meeting bot, open release checksum, version/date. Avoid logo walls unless real.
5. **The four jobs, one section each** (launcher, dictation, meeting notes, notes), each with a short claim, one UI visual or small demo, and a link to a docs page. Wispr and Fireflies use this "one idea per section" cadence.
6. **"Local-first" privacy section** (Granola, MacWhisper, Wispr all give it its own heading). Say what stays on the Mac and what, if anything, leaves it, in plain terms.
7. **Comparison/"Why Lintel"** table against the categories users already know (Raycast + Wispr/Superwhisper + Granola/Otter). Superwhisper has a "Compare" footer path; most others don't, which is a gap an agent-friendly page can fill.
8. **Pricing.** On-page or one click away, with the free tier stated. If it is free for now, say so plainly.
9. **FAQ** (visible, 6 to 10 questions) mirrored in `FAQPage` JSON-LD. Circleback, Granola and Superwhisper already do this.
10. **Closing CTA**, repeat of the hero CTA with the version and checksum line.
11. **Footer.** Docs, changelog, security/privacy, GitHub or release notes, contact, language switch, `llms.txt` link.

---

## 5. Recommendations for Lintel

Each item says whether it rests on measurement or opinion.

**Performance and Lighthouse (measured basis)**

1. Treat Lighthouse 100/100/100/100 as achievable. The best competitor mobile Performance is 77 (Granola) and no competitor reaches 100 in all categories. The reason they lose is JS and media weight (TBT 0.3 to 3.8 s, 1 to 8 MB). A static export with almost no client JS and a small hero image is the differentiator. Keep the demos prerendered and hydrate only near the viewport, as AGENTS.md already requires.
2. Do not copy the heavy hero treatments. Raycast's animated art (5.4 MB, LCP 9.1 s) and Superwhisper's photo hero (LCP 8.7 s) are the two worst LCPs here. If the new look uses a mascot or gradient hero, ship it as a single optimized AVIF/WebP or inline SVG and put a numeric budget on it.
3. Avoid a consent banner. Aqua's Cookiebot overlay covers the fold; Otter has a preference center. Lintel's "no third-party requests, no cookies" rule is a real advantage and can be stated on the page.
4. Hit Accessibility 100. Only 3 of 9 reach 96+ and none hit 100, so contrast and labels are a cheap place to beat everyone. Check low-contrast secondary text on the warm palette (I did not diagnose the failing audits; Superwhisper desktop scored lowest at A81 and Wispr desktop A84).

**Messaging and structure (opinion supported by the table)** 5. Lead with the category-defining constraint, not the feature list. The strongest hero lines pair a job with a differentiator: Granola's "Without a meeting bot", MacWhisper's "No bots joining", Aqua's third-party rank. Lintel's equivalent is "four tools, one Mac app, local first". Keep the AGENTS.md rule of "local first, your call" and never "nothing is uploaded". 6. Give privacy its own section with a plain-language heading ("Private by default" style). Wispr, Granola, Aqua and MacWhisper all give privacy its own heading or hero line, and for a local-first app it is the headline benefit. 7. Use the Aqua/Granola/MacWhisper pattern for proof: one specific, checkable third-party fact beats a logo wall. If Lintel has no such fact yet, show verifiable artifacts instead: signed DMG, SHA-256 line, version and release date, open changelog. 8. Put a visible requirements line under the hero CTA (macOS version, chip, Homebrew if offered). Raycast does this and it reads as honest. 9. Show the product in its final state above the fold, at fixed size. Granola's "Enhancing notes" micro-animation and Aqua's window mock-up are the right amount of motion; Wispr's text-on-path is a good "signature" but costs JS.

**Mascot (opinion; only one data point)** 10. Fireflies is the only site here with a mascot, and it works because Fred is also the agent's persona and appears in section titles, not because it is decorative. Following that, make the Lintel mascot a recurring functional element (empty states, section markers, the "recording" state in the dictation demo) rather than a one-off hero illustration. Draw it as inline SVG with a small number of paths so it costs bytes, not LCP. Note the contrast with the Mac-native peers (Raycast, Superwhisper, MacWhisper, Aqua), which have no character at all; a mascot would differentiate Lintel from them, but it also makes it look closer to Fireflies' enterprise brand if done in a similar 3D style. A flat/line style that matches the app's look would avoid that.

**Agent and AI discoverability (measured basis for items 11 to 14, opinion for 15)** 11. Publish `llms.txt` (8 of 9 competitors do; MacWhisper lacks it and also lacks JSON-LD, which is a visible gap). Follow Raycast's format: H1, blockquote summary, factual short paragraph (what it is, platform, price, license/availability, founded), then links. Add an `llms-full.txt` only if it can stay accurate; Fireflies' 3.1 MB file and Otter's HTML-served "file" show how it goes wrong. 12. Ship JSON-LD: `Organization`, `WebSite`, `SoftwareApplication` (applicationCategory, operatingSystem "macOS", offers with price 0 if free, downloadUrl, softwareVersion from the release) and `FAQPage`, mirrored from visible text. Competitors with this set: Circleback, Granola, Superwhisper. Respect the claims registry from AGENTS.md: no `aggregateRating` without a real, sourced rating. 13. Keep `robots.txt` open to everything; no competitor blocks AI crawlers and blocking would only hurt recommendation likelihood. 14. Write factual, quotable, comparison-ready copy: a "Lintel vs Raycast / Wispr Flow / Superwhisper / Granola" section or page, with a table of what runs locally and what does not, using only claims in the registry. Assistants lift comparison tables and FAQ answers more readily than slogans (opinion; I did not test this). 15. Make the FAQ answer the questions assistants get asked: "Is Lintel free?", "Does Lintel work offline?", "Where is my audio processed?", "Does it need a bot in my meeting?", "Which macOS versions?", "Is it open source?" (opinion; check each against the product before publishing).

**Risks / things I did not verify**

- One Lighthouse run per cell, from a single network. Rerun with median-of-5 before quoting these numbers externally.
- I did not read every competitor's pricing or FAQ page; those cells marked `~` came from DOM/JSON-LD hints.
- I did not test whether any assistant actually uses `llms.txt`.
- Competitor copy and layouts change often (Granola and Wispr showed promo banners on the capture date); screenshots are dated 2026-12-11.
