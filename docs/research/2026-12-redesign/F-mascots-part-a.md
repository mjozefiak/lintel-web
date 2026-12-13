# Mascots, part A: how living mascots are built and used

Date: 2026-12-11. Method: public web reads, `curl` byte counts, and a Playwright/Chrome network probe of github.com and duolingo.com (scripts kept outside the repo, in /tmp). Nothing project-specific was sent anywhere. Claims marked **unverified** could not be confirmed from a primary source.

## 1. ChatGPT voice-mode orb

- **Form:** a blue-white fluid sphere in the centre of the voice screen. May 2024 demo used animated black dots; the blue sphere replaced them on 2024-09-24 with the Advanced Voice rollout ([TechCrunch](https://techcrunch.com/2024/09/24/openai-rolls-out-advanced-voice-mode-with-more-voices-and-a-new-look), [BGR](https://bgr.com/tech/chatgpt-advanced-voice-is-now-rolling-out-for-plus-and-team-users)). Later, voice also runs inline in the normal chat, with the orb as a separate full-screen mode ([itechguides](https://www.itechguides.com/?p=443424), unverified second-hand).
- **Personality / states:** no eyes, no face. All expression is motion: it pulses and swells with the voice while listening and speaking. Voice-picker screen shows one orb per voice, swiped like cards ([catalogue of the animation](https://adithyavis.github.io/awesome-mobile-app-animations/docs/animations/chatgpt-voice-profiles)). Thinking state: **unverified** exactly how it looks; community requests ask for custom colour/avatar for the orb ([OpenAI forum](https://community.openai.com/t/feature-request-customize-voice-mode-orb-color/1396625)), which tells us the orb is deliberately neutral.
- **Build:** **OpenAI has published nothing on how the orb is rendered** (their engineering post covers realtime audio, not visuals). chatgpt.com blocked my headless probe (Cloudflare challenge), so I could not inspect the DOM. Native apps render it natively (likely Metal/shader, **unverified**).
- **Open-source recreations (all WebGL/GLSL, driven by mic amplitude):**
  - ElevenLabs UI `Orb` (MIT, shadcn-style copy-into-repo): React Three Fiber + drei + three; states idle / listening / talking ([21st.dev listing](https://21st.dev/@ElevenLabs-crawled/components/orb.md), [ElevenLabs UI blog](https://elevenlabs.io/blog/elevenlabs-ui)).
  - Tutorials with OGL (tiny WebGL lib) plus Web Audio `AnalyserNode` feeding one amplitude uniform ([21st.dev blog](https://21st.dev/blog/react-voice-orb-components), [Medium](https://medium.com/@therealmilesjackson/building-a-voice-reactive-orb-in-react-audio-visualization-for-voice-assistants-2bee12797b93)); LiveKit ships an audio visualizer set ([docs](https://docs.livekit.io/frontends/agents-ui/audio-visualizer/custom/)).
- **Weight:** three.js route costs roughly 150-600 KB JS (I measured GitHub's three-based chunk at 117 KB gzip-ish transfer, see section 4); OGL route is far smaller. Both are heavy compared with CSS/SVG.
- **Takeaway:** the orb works because it has one continuous signal (amplitude) and no anatomy; it is easy to fake in CSS/SVG at small sizes (radial gradients + scale/blur), with WebGL only worth it for hero scale.

## 2. Grok companions (Ani, Rudi/"Rudy", Valentine) and the Grok bot

- **Form:** full-body animated 3D characters in the Grok iOS app, July 2025: Ani (anime goth girl), Rudi (red panda, with a "Bad Rudi" mode), later Valentine (male, Grok 4-powered) ([NBC](https://www.nbcnews.com/tech/internet/grok-companions-include-flirty-anime-waifu-anti-religion-panda-rcna218797), [Engadget](https://www.engadget.com/ai/groks-ai-chatbot-now-includes-companions-for-you-to-romance-133017601.html), [Tom's Guide](https://www.tomsguide.com/ai/i-tried-groks-new-companion-feature-and-ive-never-felt-so-uncomfortable)).
- **Personality:** a moving avatar, a voice that shows emotion, and scripted poses/backgrounds that change with the conversation ([TestingCatalog](https://www.testingcatalog.com/grok-debuts-interactive-ai-companions-on-ios-with-anime-avatars.md): "fully animated, can change backgrounds and make different moves"). The personality lives in the system prompt; the avatar is a presentation layer.
- **Tech:** **unverified.** I found no xAI statement or credible reverse-engineering on Unity vs Live2D vs native 3D; none of the sources say. Do not repeat "Unity" or "Live2D" as fact.
- **Status:** one low-quality guide ([layer3labs](https://www.layer3labs.io/guides/grok-companions-explained)) claims xAI wound down the dedicated 3D companion mode in July 2026. Single source, **unverified**.
- **The Grok "bot" / logo:** the product mark is an abstract slashed-circle glyph, not a character. x.ai blocked my headless fetch, so animated-logo details are unverified.
- **Takeaway for us:** the companion route is high-cost (real-time 3D, content moderation, uncomfortable press) and wrong for a calm professional tool. Borrow only the idea that state changes are visible (pose / background shifts).

## 3. Angular mascot

- **There is an official mascot: "Angie".** The angular.dev press kit has an "Angular mascot" section: "Angie is the official mascot of the Angular framework", with folders of "different file formats and poses", preview "angular_mascot_cheerful.png" ([press kit](https://angular.dev/press-kit); asset path `assets/images/press-kit/angular_mascot_cheerful.png`). It is a downloadable brand asset, **not a presence on the homepage or docs**; I did not see her in angular.dev's HTML.
- **The brand's moving element is the logo, not a character:** since v17 (2023, "modernized logo") the red shield became a gradient icon, with static and **animated gradient** variants in the press kit (GIF). "Angular Signals" variation shown as an example of adapting the shield ([press kit](https://angular.dev/press-kit)). My premise of a 2025 "Angular 20 Gradient" rebrand is not supported: the gradient dates from 2023.
- **Form of Angie:** pose and format list not enumerated on the page (unverified beyond "cheerful").
- **Weight:** angular.dev homepage HTML is 102 KB; `site.webm` there is 102 KB (purpose not confirmed).
- **Takeaway:** Angular proves a framework can be loved with a gradient mark + a mascot kept in a press kit and community use; the mark does the daily work.

## 4. GitHub: Mona the Octocat (and Ducky, Copilot)

- **Origin:** the Octocat began as "Octopuss", stock art by Simon Oxley (iStock). GitHub's founders picked it for a 404 page and in-house illustrator Cameron McEfee expanded it into "Mona Lisa the Octocat" ([Cameron McEfee](https://cameronmcefee.com/work/the-octocat/), [Fast Company](https://fastcompany.com/1672164/meet-the-accidental-designer-of-the-github-and-twitter-logos)). "Monatar" returned no source in my searches (unverified; the Monatars were generated Octocat avatars).
- **Current brand rules ([brand.github.com/graphic-elements/mascots](https://brand.github.com/graphic-elements/mascots)):** primary mascot Mona ("expressive and energetic attitude"); second mascot **Ducky**. "Octocat 2.0" is the current model, "more emotive and functional in 3D space", used in illustration, animation, stickers. Variants: brighter purple Mona in dark mode, **pearl-textured Mona reserved for the AI/Agents theme**. Original flat Octocat = throwback only; outline style being deprecated; Monamoji (emoji set) for community only, with animated ones on Giphy.
  - **Rules worth stealing:** "less is more"; not as space fillers; not as logos; **do not use to explain, interrupt, sell, or for serious topics (money, security, enterprise, apologies, crises)**; public use needs brand-team approval.
- **Homepage illustration approach:** hand-painted by João Ribeiro, in-house; Mona "leads visitors through the homepage story", starting on a blank planet and moving down the page; compression tuned with the site team ([GitHub blog](https://blog.github.com/engineering/user-experience/how-we-illustrate-at-github/), older homepage; **today's homepage is different**).
- **Measured on github.com today (Chrome, 2026-12-11):**
  - 3 `<canvas>` elements (175x175 and two 137x137, WebGL context, wrapper class `Wrapper__...`/`Canvas__...`) in the `CtaBanner` section render a **3D Mona from `mona-smile-ed98645af5c751ba.glb`, 222,804 B** (model/gltf-binary), requested up to 3 times in the same load (cache not shared across the three instances at fetch time). A separate chunk with `WebGLRenderer` and `GLTFLoader` is 117,750 B transfer (three.js-style). The page's `landing-pages-*.js` is 627,687 B. So **a "living" 3D Mona costs about 340 KB (glb + renderer) plus app code**, at under 180 px, below the fold.
  - Hero: `hero-light.mp4` 1,307,532 B (dark variant also exists), `autoplay=false loop=false` until triggered; Copilot "fusion" loop is an **AV1 mp4, 310,564 B** (`copilot-fusion-light-av1-crf60.mp4`), a very aggressive compression.
  - Ducky is a still: `ducky-c9ab74b64c4d1e8d.webp` **2,738 B**; a 156x96 PNG with outline layers 15,850 B. Copilot logo tile `copilot-*.webp` 2,206 B.
  - Fonts: Mona Sans VF 219,388 B woff2; Mona Sans Mono VF 37,364 B.
  - **Zero** Lottie/Rive players on github.com or /features/copilot; the feature page has 201 inline SVGs, 1 canvas, 3 looping muted mp4 (555-845 KB each) and four ~74-96 KB webp stills (the "riveraccordion" filenames are a naming leftover, not Rive files: they are webp).
- **404 page:** the old parallax Octocat is gone. github.com/404 is now a static page (93.5 KB HTML) with two **inline base64 SVG** images (`data-static-error-asset="404-background"` and `404-illustration"`), served as a no-JS static error page. Most 2013-era "parallax Octocat" descriptions are out of date.
- **Copilot mascot:** GitHub's brand site names Copilot and Hubot as Mona's sidekicks in older material; the current mascots page lists only Mona and Ducky (unverified where Copilot's own face lives). Copilot CLI got an animated **ASCII** banner of a 3D-style Copilot mascot ([GitHub blog](https://blog.github.com/engineering/from-pixels-to-characters-the-engineering-behind-github-copilot-clis-animated-ascii-banner/)): about 20 frames, about 3 s, 11x78 chars, 80 ms/frame, plain text + semantic role map (border, eyes, head, goggles, shine) themed via 4-bit ANSI; skipped in screen-reader mode; opt-in after first run; non-blocking. About 6,000 lines TypeScript for terminal quirks.
- **Universe / Octoverse:** not inspected (unverified formats).
- **Takeaway:** GitHub's real production stack for a mascot is **still illustration + MP4 + one small WebGL glb**, not Lottie/Rive. Their own rules say the mascot must not interrupt or explain.

## 5. Other instructive cases

### 5a. Duolingo (Duo and the World Characters)
- **Form:** flat vector characters (Duo, Lily, Bea, etc.) with lots of personality in eyes/brows and body squash.
- **App tech:** **Rive**. Official post: more than 20 mouth shapes (visemes) per character, across ten World Characters; each character has its *own* version reflecting its personality; timings come from TTS/ASR (word and phoneme timing sent as data, **not video**); the Rive state machine plays visemes in sync with audio; idle behaviour (head nods, blinking, eyebrows) runs in parallel; a final reaction state shows right/wrong ([Duolingo blog](https://blog.duolingo.com/world-character-visemes)).
- **Lily video call:** head and body are separate nested artboards; 8 head x 8 body animations combine into 64+ idle variants (no visible loop); "thinking" latency is hidden as a head tilt/ponder; expressions: lean in (intrigued), squint/head shake (confused), eyebrow + nod (impressed), eye roll (unimpressed); **final Rive file under 1 MB** ([Rive case study](https://rive.app/blog/duolingo-s-ai-powered-video-call-brings-lily-to-life)). Rive claims a 15x size reduction vs older assets (vendor claim, unverified).
- **Marketing site (measured):** duolingo.com splash uses **Lottie JSON**, six files of 41,474 / 44,715 / 52,280 / 108,504 / 140,121 / 172,754 B (`/lottie/splash/*.json`), plus a cookie-consent banner. Page HTML only 11 KB (client rendered). So Duolingo uses Rive in-app and Lottie on the web landing.
- **Why instructive:** idle variation + eyebrows + blink do more than the body; thinking = visible, intentional pose.

### 5b. Go gopher
- **Form:** a flat, almost shapeless blue gopher with two eyes and two teeth (Renee French; licence on the original is CC-BY per common knowledge, I did not verify it in this run).
- **Use:** go.dev uses it as small SVG illustrations (`biplane.svg` 11,882 B, `ladder.svg` 18,644 B, `pilot-bust.svg` 13,260 B, favicon 17,826 B; biplane is 5.4 KB gzipped). No animation, no JS. Personality comes from a variety of situations ("gopher doing X"), not from motion.
- **Takeaway:** a still SVG in many scenes is the cheapest path to character; sizes are 5-20 KB.

### 5c. Rust Ferris
- **Form:** orange crab; unofficial mascot by Karen Rustad Tolva ([Rust Foundation](https://rustfoundation.org/media/celebrating-rusts-birthday-with-karen-tolva-creator-of-ferris-the-rustacean/)); trademark policy says free to use. rust-lang.org itself uses only the gear logo; Ferris is not on the front page (checked HTML).
- **Asset:** `rustacean-flat-happy.svg` = 7,439 B ([rustacean.net](https://www.rustacean.net/)). Variants: happy, gesture, panic, "says" (CLI speech bubble `ferris-says`).
- **Takeaway:** a mascot that earns love by being **a community meme with multiple emotional variants** (happy / panic / gesture). The 3-4 state sheet is the whole expression system.

### 5d. Microsoft Clippy and Mico (Copilot, Oct 2025)
- **Clippy:** failed by interrupting ("It looks like you're writing a letter"), no memory of dismissals, no real intelligence behind the popup, and being modal to attention. Press revisited it with Mico ([Euronews/AP](https://www.euronews.com/2025/10/26/microsoft-hopes-mico-succeeds-where-clippy-failed-as-tech-companies-warily-add-personality)).
- **Mico:** an animated, expressive blob ("listens, reacts, and even changes colors to reflect your interactions"), **on by default in voice mode, user can turn it off**; tap it repeatedly and it turns into Clippy (easter egg, [TechCrunch](https://techcrunch.com/2025/10/23/microsofts-mico-is-a-clippy-for-the-ai-era), [MacRumors](https://www.macrumors.com/2025/10/24/microsoft-clippy-returns-copilot-update/)). A `/clippy` command is reported by [Windows Central](https://www.windowscentral.com/artificial-intelligence/microsoft-copilot/microsofts-new-copilot-has-a-secret-it-can-turn-into-clippy-if-you-know-how) only (unverified). Rendering tech not disclosed.
- **Takeaway:** the blob/orb family again (like ChatGPT); the self-aware nod to Clippy is cheap goodwill. Mico is tied to voice activity, so it appears only when the user is in a conversation.

### 5e. Claude Code's Clawd (terminal mascot)
- **Form:** a small pixel-block figure built from block characters (like `▐▛███▜▌`) in the welcome screen ([GitHub issue](https://github.com/anthropics/claude-code/issues/24926), [Stark Insider](https://www.starkinsider.com/2025/10/clawd-ai-retro-mascot-command-line.html)). A later `/buddy` pet is reported by community write-ups: 5 lines x 12 chars, **3 animation frames per species**, hat overlays ([dev.to](https://dev.to/damon_bb9e4bba1285afe2fcd/claude-buddy-the-complete-guide-to-your-ai-terminal-pet-all-18-species-rarities-hidden-22da), unverified, community).
- **Takeaway:** a mascot can be 3 frames of text. The charm is constraint plus context (it lives in the environment where the product lives).

Not covered: Raycast (no dedicated mascot found in this pass), Arc/Browser Company, Notion/Slack/Linear, Perplexity, Cursor. Skipped as less instructive for a calm mascot; unverified.

## Lessons

1. **A mascot feels alive from three cheap signals:** blink (random 3-6 s interval, 100-150 ms), a slow idle (1-2 px breathing or float, 4-6 s period), and a delayed head/eye follow. Duolingo layers idle variation so loops are never visible (8x8 = 64+ idles).
2. **Reacting beats looping.** A state change (listening -> thinking -> done) is the best expression, because it carries information. Lily hides latency as a deliberate "ponder" tilt, which is exactly the thinking state for a transcription/summary app.
3. **Abstract signal-driven forms (orbs, blobs) need no anatomy.** ChatGPT's orb and Mico read as alive from one value (amplitude). They scale from 32 px to full screen and are the safest route to "calm and professional".
4. **Expression at 32-96 px:** only these survive: eyes open/closed (blink), eyes looking left/right/up, brow tilt (2 states), mouth as a dot / line / small open curve, and whole-body scale (squash 3-5%). Anything finer (pupils, teeth, lashes) disappears under about 64 px. Duolingo's own set shows eyebrows + eyes do most of the work.
5. **Annoying (Clippy) = interrupting, modal, ignoring dismissal, no relevance.** GitHub's own rules forbid mascots from interrupting, selling, or explaining, and from serious topics (money, security, apologies). Mico is opt-out and tied to voice. Rule for us: the mascot never moves while the user is reading or typing, never blocks content, never speaks first.
6. **Variation of situation > variation of motion.** Go's gopher and Ferris get love from many still scenes and a handful of emotions (happy/panic), at 7-19 KB SVG each.
7. **Ship the final state first.** Server-render the SVG pose, hydrate animation after idle, and make `prefers-reduced-motion` show only that pose (maybe a single non-looping blink). GitHub's Copilot CLI banner is opt-in after first run and skipped for screen readers; the same non-blocking mindset applies.
8. **Hide the character in a fixed box** so CLS is 0 (GitHub's canvases are small fixed boxes, 137-175 px).
9. **Formats ranked by weight (observed numbers):**
   1. CSS/SVG states, 2-20 KB (Go SVGs 12-19 KB, Ferris 7 KB, Ducky webp 2.7 KB); zero JS or tiny.
   2. Rive `.riv`, about 15 KB for simple UI loops (rive.app sample 14,612 B), under 1 MB for the full Duolingo Lily; plus a runtime (wasm, tens to hundreds of KB; **I did not measure the runtime size**, treat as unverified).
   3. Lottie JSON, 40-175 KB per scene on duolingo.com; runtime player extra.
   4. Raster webp stills, 2-95 KB.
   5. Looping MP4/AV1, 310 KB to 1.3 MB (GitHub).
   6. WebGL: three.js plus glTF, about 340 KB total for GitHub's Mona at 137-175 px, plus main-thread cost.
   Recommendation for a Lighthouse 95+ site: category 1 first; Rive only if we need state-machine interactivity; avoid WebGL below the fold.
10. **Give the personality a single memorable trait and a voice in copy,** not just motion (Ferris says, Mona's "expressive and energetic", Mico's Clippy joke). A small easter egg (poke the mascot) is cheap and loved, as long as it is off the critical path.
11. **Restraint is brand.** "Less is more", not as a space filler, and different treatments for dark mode / AI theme (GitHub's pearl Mona) show a tokenised mascot can follow the design system rather than fight it.
12. **Do not copy what you cannot verify:** OpenAI's orb build, Grok's 3D stack and Raycast/Arc/Cursor mascots are unconfirmed here; build our own and measure.
