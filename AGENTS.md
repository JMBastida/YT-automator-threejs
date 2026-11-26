# AGENTS.md — yt-tech-automator Workflow & Conventions

This repository builds educational tech explainer videos (AI, hardware, smartphones, software security) centered around **video-game-inspired 3D Lego/voxel worlds** (`voxel_world`, extracted from Geminisland) paired with deep editorial dark studio lighting (`#0F1117` → `#161B26`), SVG film grain, glowing accent palettes (`#76B900` emerald, `#38BDF8` cyan, `#F43F5E` coral, `#FBBF24` gold), and supporting 2D/3D editorial cutaways.

Every video supports **dual-language tracks (English + Spanish)** sharing the **exact same visual timeline** (1920x1080 @ 30fps) plus `.srt` subtitles.

---

## Primary Interactive Workflow

By default, **the agent acts directly as scriptwriter, storyboard designer, and scene coder** during chat sessions — do **not** call Gemini storyboard/Imagen asset generation scripts automatically unless the user asks for them. For voiceover synthesis, **Gemini TTS** (`gemini-3.8-flash-tts`) is the primary audio engine (with `--provider draft` available for free local timing drafts).

Whenever the user asks for a new video topic (e.g., *"Make a 20s explainer on Neural NPUs vs GPUs"*):

0. **YouTube Research Workflow (When the User Shares a YouTube URL):**
   - For talking-head / audio-driven videos (transcript only):
     ```bash
     npm run fetch-transcript -- --url "<URL>"
     ```
   - For visual explainers with diagrams, charts, or motion beats (transcript + timestamped keyframes + `contact-sheet.jpg` + auto-matched `src/logos/` & `src/characters/`):
     ```bash
     npm run fetch-reference -- --url "<URL>"
     ```
     (Supports `--mode auto|chapters|scene|interval` and `--max-frames 16`.)
   - Read the resulting `/research/<slug>.txt` (and inspect `research/<slug>-beats/contact-sheet.jpg` or key beat JPEGs when `--visuals` was used), distill the core tech concepts, data points, and visual structure (stripping sponsors, channel plugs, and filler), and propose or directly build the dual-language voxel-first storyboard JSON in `src/storyboards/`.

1. **Author the Storyboard JSON Directly:**
   - Create `src/storyboards/<slug>.storyboard.json` following `Storyboard` in `src/types/storyboard.ts`.
   - Keep scenes 5–12 seconds each (`fps: 30`, `width: 1920`, `height: 1080`).
   - Balance `narration.en` and `narration.es` syllable counts closely (~2.3–3.0 syllables/sec) so both languages fit the exact same `durationSeconds` cleanly at natural podcast pacing.
   - Reference `audioTracks` as `audio/<slug>-en.wav` & `audio/<slug>-es.wav` and `subtitles` as `subtitles/<slug>-en.srt` & `subtitles/<slug>-es.srt`.
   - Include subtle `sfxCues` (`whoosh`, `pop`, `click`, `chime`, `type`) timed to key animations.
   - **Viral Vertical Shorts (`shorts` array):** Always define **2–3 standalone bilingual Shorts** (`id`, `hookTitle: { en, es }`, `sceneIds: string[]` totaling ~30–55 seconds) inside every storyboard JSON. `src/Root.tsx` automatically registers each Short as `<CompPrefix>-<ShortId>-EN` and `<CompPrefix>-<ShortId>-ES` at `1080×1920` (9:16, 30fps) via `ShortExplainer.tsx`, reusing the cached per-scene `.wav` clips (**0 extra Gemini TTS tokens**) with dynamic karaoke `ViralCaptions`, top editorial hook banners, Reels/Shorts UI safe zones (above bottom `360px`, away from right `140px`), and snappy `0.15s` inter-scene padding. Batch render anytime with `npm run render:shorts`.
   - **Auto-Registration:** Because `src/storyboards/registry.ts` uses Webpack `require.context`, dropping any new `.json` into `src/storyboards/` automatically registers `<slug>-EN`, `<slug>-ES`, and all `<slug>-<shortId>-EN/ES` Shorts in Remotion Studio — no manual edits to `src/Root.tsx` needed.

> [!IMPORTANT]
> **Strict Anti-PowerPoint & Editorial Motion-Design Rules:**
> - **BAN PowerPoint Boxes & Sentences:** Do **NOT** use `DiagramCard` or boxed rectangles with titles and bullet/paragraph text on screen. **Max 1–3 words per visual label** (e.g., `"$125"`, `"CUDA"`, `"22% Billing"`)—let the voiceover carry all sentences.
> - **Bespoke 1920×1080 Illustrated SVG Worlds:** Every scene must be a dedicated multi-layer SVG world (background depth silhouette, midground animated vector metaphor/simulation, foreground particles/glows, and camera-zoom transitions) rather than generic templates.
> - **Never use the same scene archetype twice in a row.** Rotate continuously across the 5 editorial archetypes: `kinetic_hook`, `full_canvas_metaphor`, `split_versus`, `timeline_track`, and `presenter_breakdown`.
> - **Trigger a visual beat or `CameraRig` shift every 3–4 seconds** (`camera.focuses`, scanning beams, particle bursts, animated line draws, or articulated narrator gestures) with snappy overshoot springs (`damping: 12, stiffness: 180`).

2. **Build Custom Topic Visuals / Multi-Engine Illustrations (Video-Game-First Engine Mix):**
   - Each storyboard scene supports `engine?: 'svg_world' | 'three_toon' | 'continuous_world' | 'voxel_world'`.
   - **VIDEO-GAME SCENE PRIORITY RULE:** Every newly generated video should be **primarily centered on `voxel_world` (target ~60–75%+ of scenes)**—building bespoke, topic-specific 3D Lego/voxel worlds with color-coded zones, custom `VoxelStructureSpec` sets, glowing `VoxelDataBlockStream` packets, animated `VoxelCharacter` workers/actors, and dynamic **Aerial Overview ↔ First-Person POV** camera walkthroughs. Use `svg_world`, `continuous_world`, and `three_toon` selectively as **supporting cutaway accents** (e.g., an opening `kinetic_hook` stat, a rapid `split_versus` comparison, or an isolated 2D cutaway pipe):
     - **`voxel_world` (PRIMARY — Procedural Video-Game Lego/Voxel 3D Engine extracted from Geminisland):**
       - Default choice for explaining concepts spatially: procedural 3D campuses, data centers, memory cities, network fortresses, security checkpoints, architecture walkthroughs, color-coded infrastructure zones, and first-person POV fly-throughs past glowing data blocks and articulated voxel characters.
       - Built on `src/components/three/voxel/` (`voxCore`, `VoxelGround`, `VoxelCharacter`, `VoxelSetBuilder`, `VoxelWorldStage`, `VoxelWorlds`) with 4-corner baked AO greedy meshing, 3D chamfered bevel brick-seam shaders, optional raised Lego top studs, and deterministic dual-camera transitions (**Aerial Overview** ↔ **First-Person POV**).
       - **Character Presets & Reference Images (`src/characters/`):** Named character presets (`src/characters/*.json`, auto-loaded via `registry.ts`) can be referenced directly via `"preset": "<id>"` in `voxelWorld.characters` (supporting `leather_jacket`, `turtleneck`, `glasses`, `facialHair`, `customHeadOps`/`customTorsoOps`). Whenever the user attaches a reference portrait photo (or places one in `research/`), inspect it directly to extract their exact `VoxelAppearance` colors/features and save or reuse a preset in `src/characters/` (**0 extra API tokens**).
       - **Company/Brand Voxel Logos (`src/logos/`):** Reusable 3D voxel brand logos (`src/logos/*.json`, auto-loaded via `registry.ts`: `nvidia`, `google`, `openai`, `tsmc`, `microsoft`, `apple`, `meta`, `anthropic`, `amd`) can be mounted directly onto any `VoxelStructureSpec` via `"logo": "<id>"` (`logoFace?: 'front' | 'back' | 'both'`), placed as freestanding monuments (`kind: 'logo_sign'`), or added to `voxelWorld.logos[]`. Whenever a scene discusses specific companies, mount their voxel logos onto walls, arch gates, racks, or plaza signs.
       - **STRICT DETERMINISM RULE:** Zero `useFrame()` delta accumulation and zero `Math.random()`. All camera keyframes, `VoxelCharacter` gaits/paths, and `VoxelDataBlockStream` packets are driven strictly by `useCurrentFrame()` and `fps`.
     - **`svg_world` (Supporting 2D Editorial SVG Engine):** Use sparingly for punchy `kinetic_hook` statistical openers, `split_versus` tradeoffs, `timeline_track` dates, or `StickCharacter` presenter callouts (`SceneContainer`, `CameraRig`, `StickCharacter`, `FlowArrow`, `AnimatedCounter`).
     - **`three_toon` (Supporting Stylized 2D-Look 3D Engine via `@remotion/three` + R3F + Drei):**
       - Optional supporting engine for isolated close-up hardware silhouettes (single GPU rack, padlock gateway, shield) when a cel-shaded `<Outlines>` cutaway fits better than a full voxel diorama.
       - Built on `src/components/three/` (`ThreeToonStage`, `ToonPrimitives`, `ThreeWorlds`) with `Config.setChromiumOpenGlRenderer('angle')` in `remotion.config.ts`.
       - **STRICT 3D DETERMINISM RULE:** Never use `@react-three/fiber`'s `useFrame()` to mutate or accumulate animation state. Drive 100% of transforms, `CatmullRomCurve3` packet progress, springs, and camera motion directly from Remotion's `useCurrentFrame()` and `fps`.
     - **`continuous_world` (Supporting Cutaway 2D World + Path-Tracking Camera via `@remotion/paths`):**
       - Optional supporting engine for 2D cross-section pipe/supply-chain sequences where a camera tracks crates across connected cutaway rooms (`src/components/continuous/`).
       - **Multi-Scene Seamless Continuity:** Consecutive scenes sharing `engine: 'continuous_world'` and the same `visuals.continuousWorld.worldId` automatically suppress hard enter/exit cuts and advance along one continuous world timeline across both 16:9 (`TechExplainer`) and sliced 9:16 Shorts (`ShortExplainer`).

3. **Generate Voiceover Audio, `.srt` Subtitles & Lip-Sync Envelopes:**
   - **Primary (Gemini TTS — default):**
     ```bash
     npm run generate:audio -- src/storyboards/<slug>.storyboard.json
     ```
     - **SDK & Endpoint:** `@google/genai` with `httpOptions: { apiVersion: 'v1beta' }`, `model: 'gemini-3.8-flash-tts'`, `temperature: 1`, `responseModalities: ['audio']` (`GEMINI_API_KEY` from `.env`).
     - **Voice:** `speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName: 'es-es-assistant-3'` for both **Spanish** and **English** (overridable via `--voice-es` / `--voice-en` or `GEMINI_VOICE_ES` / `GEMINI_VOICE_EN`).
     - **Prompt Format:** Style directive for `"podcast"` tone + `## Transcript:\nEspañol: <text>` or `## Transcript:\nEnglish: <text>`.
     - **Per-Scene Audio & Hash Cache:** Synthesizes individual `.wav` clips at `public/audio/<slug>/<scene-id>-<lang>.wav` and stores SHA-256 hashes of `(narrationText + voiceName + model + style)` in `public/audio/<slug>/audio-manifest.json`. Any unchanged scene with an existing `.wav` on disk is skipped (**0 API calls**), unless `--force` or `--scene <scene-id>` is passed.
     - **Auto-Synced Scene Durations:** Automatically sets each scene's `durationInFrames` (and updates `durationSeconds` in the storyboard JSON) to `max(durationEN, durationES) + 0.4s` padding so visuals never cut off mid-sentence.
     - **Accurate `.srt` & Lip-Sync Timings:** Extracts word-level timestamps via local `whisper` (if installed) or `gemini-3.8-flash` audio transcription clamped to PCM vocal activity bounds (with audio-envelope + syllable-weighted fallback), plus computes 30fps `frameAmplitudes` from each clip into `audio-manifest.json` and `public/subtitles/<slug>-timings.json` so both lower-third subtitles and `StickCharacter` mouth movement stay tightly synced.

> [!IMPORTANT]
> **Strict Audio Cache & Harness Rule:**
> **NEVER re-run `generate-audio.ts` when modifying visual layouts, SVG diagrams, animations, colors, or visual timing.** Only run `generate-audio.ts` when narration text is newly written or explicitly edited—and rely on `audio-manifest.json` hash caching (or `--scene <scene-id>`) so only modified scenes call the Gemini TTS API.
   - **Free Local Draft Mode (`--provider draft`):**
     ```bash
     npm run generate:audio -- src/storyboards/<slug>.storyboard.json --provider draft
     ```
     - Uses `edge-tts` if installed, otherwise falls back to the native macOS `AVSpeechSynthesizer` helper (`scripts/macos-tts.swift`):
       - **English:** `Ava (Premium)` (`com.apple.voice.premium.en-US.Ava`)
       - **Spanish:** `Marisol (Premium)` (`com.apple.voice.premium.es-ES.Marisol`)
       - **Rate / Pitch / Pause:** `195` wpm, `pitchMultiplier = 1.08`, `1.0s` pause between sentences.
   - Ensure `/public/sfx/*.wav` exists (regenerate anytime with `npm run generate:sfx`).

4. **Self-Check Layout via Rendered Stills Before Hand-off:**
   - Run `npm run typecheck` to ensure zero TypeScript errors.
   - Capture 1 representative still per scene (e.g. mid-scene once springs settle) using:
     ```bash
     npx remotion still build <slug>-EN out/preview/<slug>-s1.png --frame=90 --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
     ```
   - Inspect the rendered PNGs (via `read_file`) to verify zero text overlaps, clean spacing, readable subtitles, and balanced framing in both EN and ES before telling the user to preview in `npx remotion studio`.

---

## Project Layout

- `src/storyboards/` — Storyboard JSON files (`*.storyboard.json`) + `registry.ts` auto-loader (bundles storyboards & `*-timings.json`).
- `src/characters/` — Reusable named `VoxelCharacter` presets (`*.json`) + `registry.ts` auto-loader (`jensen-huang`, `colette-kress`, `ai-engineer`, etc.).
- `src/logos/` — Reusable 3D voxel brand logo presets (`*.json`) + `registry.ts` auto-loader (`nvidia`, `google`, `openai`, `tsmc`, `microsoft`, `apple`, `meta`, `anthropic`, `amd`).
- `src/components/` — Base visual building blocks (`SceneContainer`, `CameraRig`, `StickCharacter`, `ViralCaptions`, `DiagramCard`, `FlowArrow`, `AnimatedCounter`, `IconMap`).
- `src/components/three/` — Stylized cel-shaded 3D engine kit (`ThreeToonStage`, `ToonPrimitives`, `ThreeWorlds`) and procedural Lego/voxel 3D engine (`src/components/three/voxel/`).
- `src/components/continuous/` — Cutaway 2D continuous world + `@remotion/paths` camera-tracking kit (`ContinuousWorldStage`, `WorldCamera`, `PathRunner`, `ProceduralActor`, `CutawayWorlds`).
- `src/scenes/DynamicScene.tsx` — Multi-engine scene router (`svg_world`, `three_toon`, `voxel_world`, `continuous_world`, plus 9:16 vertical mode).
- `src/compositions/TechExplainer.tsx` — Shared 16:9 visual timeline + seamless multi-scene `worldId` continuity + dual-language `<Audio>` + timed SFX + lip-sync amplitudes.
- `src/compositions/ShortExplainer.tsx` — Native 1080×1920 (9:16) vertical Shorts/Reels composition reusing cached per-scene `.wav` clips (`0` extra TTS calls), karaoke `ViralCaptions`, and snappy `0.15s` scene padding.
- `src/compositions/ThreeToonDemo.tsx` — Standalone 6s `ThreeToonDemo-16x9` and `ThreeToonDemo-9x16` verification demos (`0` TTS tokens).
- `src/compositions/VoxelWorldDemo.tsx` — Standalone 6s `VoxelWorldDemo-16x9` and `VoxelWorldDemo-9x16` verification demos (`0` TTS tokens).
- `src/compositions/ContinuousWorldDemo.tsx` — Standalone 8s `ContinuousWorldDemo-16x9` and `ContinuousWorldDemo-9x16` verification demos (`0` TTS tokens).
- `public/audio/` — Generated ES/EN voiceover tracks (`<slug>-en.wav`, `<slug>-es.wav`).
- `public/subtitles/` — Generated `.srt` files and word-level timing + 30fps amplitude JSONs (`<slug>-timings.json`).
- `public/sfx/` — Synthesized editorial UI SFX pack (`whoosh.wav`, `pop.wav`, `click.wav`, `chime.wav`, `type.wav`).
- `public/assets/` — Optional custom PNG/SVG illustrations.
- `research/` — Extracted YouTube metadata & clean transcripts (`<video-slug>.txt`) from `npm run fetch-transcript`.

---

## Optional External API Scripts (When User Explicitly Requests)

Do **not** invoke these automatically unless the user explicitly asks:
- `scripts/generate-storyboard.ts` (`npm run generate:storyboard -- "Topic"`) — Gemini Structured Outputs (`gemini-3.8-flash`) storyboard generator (`GEMINI_API_KEY`).
- `scripts/generate-asset.ts` (`npm run generate:asset -- --name "..." --prompt "..."`) — Google AI Studio Imagen custom illustration generator (`GEMINI_API_KEY`).
- `scripts/generate-audio.ts` with `--provider elevenlabs` or `--provider google-cloud` — Alternative studio TTS providers.
- `scripts/postprocess-audio.ts` (`npm run postprocess`) — `ffmpeg` EBU R128 (`-16 LUFS`) loudness normalization and standalone audio mastering.
