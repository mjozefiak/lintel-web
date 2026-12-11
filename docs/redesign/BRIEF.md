# Redesign v6: brief

Date: 2026-12-11. Status: Phase 2 direction, for gate G1 (visual language). Inputs: `docs/research/2026-12-redesign/` (SUMMARY-phase1, A, D, E), the app repo (`lintel/.uxproof/`, `BrandPalette`, the gallery goldens, `.ai/specs/2026-12-09-post-meeting-actions.md` and its prototype `.ai/prototypes/lintel-actions/`). Companion docs: `DIRECTION.md`, `tokens.dtcg.json`, `SHAPE-v6.md`, `COMPOSITIONS.md`.

This run was non-interactive. Owner decisions from the task brief are treated as final. Everything else I had to decide is marked **Assumption (An)** and collected at the end.

## 1. Recommendation in one paragraph

Lead with what happens after a meeting ends. Lintel has written the notes on the Mac and has prepared each follow-up: the recap email, the calendar invite, the ticket. Each one is a card that shows the sentence it came from, and nothing goes out until you click. Then show the two everyday jobs that make this possible: meeting notes and dictation. The launcher comes last, as a bonus for keyboard people. Privacy is not a section you reach at the end. It runs through the whole page as concrete lines ("saved on this Mac, encrypted", "you approve every send") that say what is true, and the full detail is on `/privacy/`. The page looks like the app: the same warm surfaces, the same system type, the same ring.

## 2. Audience

| Segment                                                                                                       | What they are doing                                                                | What they need to see first                                                                                | Evidence                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Primary: Mac office workers with back-to-back calls** (team leads, PMs, consultants, sales). EN and PL      | Leave a call with 3 to 5 things to do, re-type them into mail, calendar or Jira    | The follow-up already written, with the quote it came from, and one click to approve                       | Actions spec TLDR ("office workers who leave a meeting with follow-ups to do"). Market: Granola, Circleback, Fireflies (A §2.2–2.4)                           |
| **Secondary: people who type a lot** (writers, developers, support), often the same people as above           | Want to talk instead of type, into any app                                         | Hold a key, talk, and the text lands at the cursor, with the "um, sorry, Wednesday" removed                | Dictation is shipped (`claims.ts` `dictate`). Wispr, Superwhisper, Aqua, MacWhisper (A §2)                                                                    |
| **Trust-sensitive buyers** (Polish SMEs, legal, healthcare-adjacent, anyone whose employer bans meeting bots) | Cannot send meeting audio to a vendor cloud, or do not want a bot joining the call | Recording stays on the Mac, encrypted. No bot in the call. Every outward send is visible and needs a click | App onboarding (`onboarding.privacy/with-consent@light-m-en.png`). Granola's "without a meeting bot" and MacWhisper's local pitch [A §5, captured 2026-12-11] |
| **Tertiary: launcher users** (Raycast, Alfred, Spotlight people)                                              | Already have a launcher                                                            | That Lintel's launcher is fast and includes an encrypted clipboard history, so it can replace a tool       | `facts.ts` `panel-open`, `file-search`, `memory`                                                                                                              |

Not for (say so in `llms.txt` and the FAQ): Windows or iPhone users, Intel Macs, macOS before 26, teams that want a shared cloud workspace or an admin console.

## 3. Positioning

**Statement (internal, not copy):** For Mac users whose meetings turn into follow-up work, Lintel is a Mac app that writes the meeting notes on the Mac and prepares every follow-up for one-click approval. It also types what you say into any app. Unlike meeting bots and cloud notetakers, the recording stays on the Mac, and nothing leaves without the user's click or choice.

**The differentiators** (each must be backed by a claim, see `SHAPE-v6.md` §6). Any statement about a competitor in this brief is an internal note: it may not appear in copy until it is in `content/competitors.ts` with a `sourceUrl` and `checkedOn`.

1. **It prepares follow-ups. It does not just list action items.** The email is written, the event is set up and the ticket is filled in. Internal note, unverified: the actions spec's Problem Statement says Circleback and Fireflies push items by rule and Fireflies saves drafts [source: app actions spec, not the competitors' sites; no check date]. _Launch-gated._
2. **You see why.** Every card shows who said it and the exact quote ("You: I'll send the recap today"). _Launch-gated._
3. **Nothing goes out until you click.** This is the app's own string: "Nothing is sent, booked or created until you click." _Launch-gated._
4. **The recording stays on the Mac.** Recordings, notes and dictations are saved on this Mac, encrypted. No bot joins the call. Notes are written by the model on the Mac, or by Claude if you choose it.
5. **One app, the whole loop.** Dictation, meeting notes, the follow-ups and a launcher, in one native Mac app. MIT licence, free (`lib/jsonld.ts` `price: 0`, `lintel/LICENSE`).

## 4. Message hierarchy

Every page uses the same order. Nothing lower in the list may be visually louder than anything above it.

| Level | Message                                                            | Where                                                                       | Proof on the page                                                                                                                                      |
| ----- | ------------------------------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | **After the meeting, the follow-ups are ready for you to approve** | Home hero, `/meeting-actions/`                                              | An action card mock (evidence quote, fields, "Send", the trust line), plus the pill "Ready · 3 actions · Open"                                         |
| 2a    | **Meeting notes written on your Mac**                              | Home section 2, `/meeting-notes/`                                           | The Notes window mock: Summary, Decisions, Action items with owner and due date (`notes.preview/meeting-notes@light-m-en.png`), and the transcript tab |
| 2b    | **Talk, and it types in any app**                                  | Home section 3, `/dictation/`                                               | The dictation pill, plus the tidy-up example "Tuesday, sorry, Wednesday" → "Wednesday" (`dictation.tidy-up/standard@dark-m-en.png`)                    |
| 3     | **Launcher, clipboard history and files, one shortcut away**       | Home section 4 (compact), `/launcher/`                                      | The launcher panel mock (40 px rows, kbd footer) and the facts `panel-open` and `file-search`                                                          |
| Trust | **Local first, your call**                                         | A line in the hero, one in every section, a short home section, `/privacy/` | Concrete statements only: what is stored where, what leaves and when, who decides                                                                      |
| Close | **Download for Mac (beta)**                                        | Hero, end of every page, `/download/`                                       | Version, date, SHA-256 and requirements ("macOS 26 · Apple silicon · Free and open source")                                                            |

## 5. Tone of copy

The site uses the app's voice (`lintel/.uxproof/conventions.md`, manual rules; D §3.8). It is literal and calm. It names the mechanism instead of using an adjective, and sentences stay around 15 words. Headings are in sentence case. Buttons and links are verbs in Title Case, as in the app ("Download for Mac", "See How Actions Work"). Use the typographic apostrophe (’) and ellipsis (…). No exclamation marks, no emoji, and the word "AI" does not appear. Say "the model on your Mac" / "model na tym Macu", or name the provider once a claim covers it.

### Rules

1. **Say what happens, in order.** Never say "smart", "magic", "seamless" or "supercharge".
2. **Every promise about product behaviour is a `Claim`.** Every number is a `Fact` with `measuredOn`.
3. **Privacy is "local first, your call".** Never "nothing is ever uploaded" (decision D4). Do not reuse the app's local-setting strings "Nothing is sent anywhere." or "Nothing leaves this Mac.", or the onboarding heading "Your words stay on this Mac", as site-wide claims. In the app they describe one setting or the first day. Post-meeting actions send to Google, Microsoft, Jira and others after a click, so a blanket claim would be false.
4. **Actions prepare; you approve.** Never "Lintel sends your follow-ups" or "automatically creates tickets". Automatic sending is explicitly "Not doing" (actions spec, Scope).
5. **No model names** until a claim covers them. `tests/unit/demos-content.test.ts:73` forbids "Claude", "Qwen" and others in demo content. Naming Claude as an option needs a new claim and a scoped exception in that test (see `SHAPE-v6.md` §6).
6. **Polish is written, not translated.** Polish verbs never assume the user's gender (actions spec, UI/UX). Forms of "Ty" are capitalised as in the app ("Twoje słowa", "Lintel Ci o tym przypomni", "czeka na Ciebie"; `onboarding.privacy/with-consent@light-xl-pl.png`, `actions.js` `COPY.pl`). Use the app's Polish nouns: akcje, notatki, dyktowanie, pastylka (the pill, internal only).
7. **No social proof we do not have.** No logo walls, ratings or "trusted by". Use checkable artefacts instead: version, date, SHA-256, MIT licence and the changelog.

### Do and don't (EN)

| Don't                                                   | Do                                                                                                          | Why                                                      |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| "Your AI meeting assistant that does the work for you." | "The meeting ends. The follow-ups are ready."                                                               | No "AI". Says what happens                               |
| "Lintel automatically sends recap emails."              | "Lintel writes the recap email. You check it and click Send."                                               | Approval is the product                                  |
| "100% private. Nothing ever leaves your Mac."           | "Recordings, notes and dictations are saved on this Mac, encrypted. You decide what leaves, and when."      | D4. The first sentence is the app's onboarding string    |
| "Never miss an action item again!"                      | "Each card shows who said it: “Ola: I’ll fix the two crash reports by Thursday.”"                           | Mechanism over promise. No exclamation mark              |
| "Blazing-fast launcher."                                | "The panel opens in {panel-open} ms."                                                                       | A `Fact`, with `measuredOn`                              |
| "Works with all your favourite tools."                  | "Gmail, Outlook, Google Calendar, Jira, Slack, Linear, Asana and more. Each one only after you connect it." | Lists what is in the spec, and only once its claim ships |
| "Join 10,000+ happy users."                             | "Version 0.3.0 beta · 14 January 2027 · SHA-256 shown below"                                                | Checkable (values illustrative)                          |

### Do and don't (PL)

| Nie                                                   | Tak                                                                                                   | Dlaczego                                                      |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| „Twój asystent AI, który zrobi wszystko za Ciebie.”   | „Spotkanie się kończy. Dalsze kroki są już gotowe.”                                                   | Bez „AI”. Mówi, co się dzieje                                 |
| „Lintel automatycznie wyśle maile po spotkaniu.”      | „Lintel pisze maila z podsumowaniem. Sprawdzasz go i klikasz Wyślij.”                                 | Zatwierdzenie jest częścią produktu                           |
| „Nic nigdy nie opuszcza Twojego Maca.”                | „Nagrania, notatki i dyktowania są zapisywane na tym Macu, zaszyfrowane. Ty decydujesz, co wychodzi.” | D4. Pierwsze zdanie to tekst z onboardingu aplikacji          |
| „Zrobiłeś notatki? Lintel zrobi resztę!”              | „Nic nie zostanie wysłane, umówione ani założone, dopóki nie klikniesz.”                              | Bez rodzaju gramatycznego, bez wykrzyknika; tekst z aplikacji |
| „Najszybszy launcher na rynku.”                       | „Panel otwiera się w {panel-open} ms.”                                                                | `Fact` zamiast przymiotnika                                   |
| „Już nigdy nie przegapisz zadania!”                   | „Każda karta pokazuje, kto to powiedział: »Ola: Poprawię oba zgłoszenia o awariach do czwartku.«”     | Mechanizm zamiast obietnicy, bez wykrzyknika                  |
| „Działa ze wszystkimi Twoimi ulubionymi narzędziami.” | „Gmail, Outlook, Kalendarz Google, Jira, Slack, Linear, Asana i inne. Każde dopiero po połączeniu.”   | Lista ze specyfikacji, i tylko gdy jej claim jest `shipped`   |
| „Dołącz do 10 000+ zadowolonych użytkowników.”        | „Wersja 0.3.0 beta · 14 stycznia 2027 · SHA-256 poniżej”                                              | Do sprawdzenia (wartości przykładowe)                         |

## 6. What the page must make the visitor do or believe

- **Primary action:** download the beta DMG. There is no account, sign-up or email capture.
- **Secondary action:** open `/meeting-actions/` or `/privacy/` before downloading.
- **What the visitor should take away:** "After a call, Lintel hands me finished follow-ups to approve, and my recordings stay on my Mac."
- **What must not suffer:** the honesty rules above. A page that converts better by implying automatic sending, or "nothing leaves", fails the brief.

## 7. Assumptions

- **A1. Launch scope.** Post-meeting actions ship in the release that sets `SITE_LIVE`. Until then the actions claims block the launch audit. If actions slip, the fallback hero leads with meeting notes (BRIEF §4 level 2a moves up). SHAPE marks which blocks change.
- **A2. "Beta features count as shipped."** Proposed: features in the public pre-release count as `shipped` for claims. The owner decided only that the download may use the beta, so this is **not adopted until the owner confirms it** (SHAPE Q10). **Safe default until then:** every claim marked "(A2)" in SHAPE §6 stays `unreleased`, and the launch audit lists it as a blocker until the beta is the latest release and A2 is confirmed. `no-bot` and `speakers` must also be verified in the app before G1 closes.
- **A3. Connector names.** The list of apps on the site is the spec's v1 list (Google, Microsoft, Calendar on this Mac, Jira, HubSpot, Salesforce, Slack, Linear, Asana, Zapier, Make, webhooks). Only those in the shipping release appear, each as its own claim.
- **A4. Price.** Free, MIT, no pricing page. The FAQ says "Lintel is free and open source (MIT)".
- **A5. Claude naming.** The site may say "Claude, if you choose it" on `/privacy/`, `/meeting-notes/` and `/meeting-actions/` once a claim covers it. The hero never names a provider.
