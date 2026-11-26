---
description: End-to-end multi-engine workflow for creating a new dual-language 16:9 tech explainer + 9:16 vertical Shorts
---

# New Video Workflow (`svg_world` + `three_toon` + `voxel_world` + `continuous_world`)

Follow this checklist whenever creating a new educational tech/market video in `yt-tech-automator`.

## 1. Research & Distill (If YouTube URL Provided)
1. Extract clean transcript & metadata (or transcript + visual beat keyframes for diagram-heavy videos):
   ```bash
   # Talking-head / audio-only reference:
   npm run fetch-transcript -- --url "<YOUTUBE_URL>"

   # Visual explainer reference (extracts timestamped keyframes + contact-sheet.jpg + entity matches):
   npm run fetch-reference -- --url "<YOUTUBE_URL>"
   ```
2. Read `research/<slug>.txt` (and inspect `research/<slug>-beats/contact-sheet.jpg` if visual beats were extracted), strip all sponsor reads/channel plugs, and outline a tight 3D voxel visual narrative arc.

## 2. Select Visual Engines Per Scene (Video-Game `voxel_world` First)
Every new video should be **primarily built around video-game-style `voxel_world` 3D scenes (~60–75%+ of the video)**, using the other 3 deterministic engines selectively as supporting cutaway accents while maintaining a unified `#0F1117` dark editorial studio palette, SVG film grain, and **max 1–3 words per on-screen label**:

- **`voxel_world` (PRIMARY — Video-Game Lego/Voxel 3D Engine extracted from Geminisland):**
  - Default engine for most scenes: build bespoke procedural Lego-style campuses, data centers, security fortresses, memory cities, multi-zone infrastructure sets, animated `VoxelCharacter` workers/actors, glowing `VoxelDataBlockStream` packets, and dynamic camera swoops from **Aerial Establishing View** down into **First-Person POV** corridor runs (`src/components/three/voxel/`).
  - **Character Presets & Reference Photos (`src/characters/`):** Reuse named character presets via `"preset": "<id>"` (e.g., `jensen-huang`, `colette-kress`, `ai-engineer`). If the user attaches a reference portrait photo in chat (or in `research/`), visually sample their skin, hair, glasses, facial hair, and signature outfit into a `VoxelAppearance` JSON preset in `src/characters/` (`0` external API tokens).
  - **Company & Brand Logos (`src/logos/`):** Mount reusable 3D voxel logos (`nvidia`, `google`, `openai`, `tsmc`, `microsoft`, `apple`, `meta`, `anthropic`, `amd`) onto walls, server racks, or arch gates via `"logo": "<id>"` on any structure, or place freestanding `"kind": "logo_sign"` monuments.
  - **Determinism Rule:** Zero `useFrame()` state accumulation and zero `Math.random()`. Drive camera keyframes, worker paths/gaits, and packet streams strictly from `useCurrentFrame()` and `fps`.
- **`svg_world` (Supporting Accent — 2D Editorial SVG Worlds):**
  - Use selectively for punchy opening `kinetic_hook` stats, quick `split_versus` tradeoffs, `timeline_track` dates, and `StickCharacter` presenter breakdowns.
  - Never repeat the same 2D scene archetype twice in a row.
- **`three_toon` (Supporting Accent — Stylized 2D-Look 3D via `@remotion/three` + R3F + Drei):**
  - Use selectively for isolated hardware close-ups (single GPU rack, padlock gateway, shield) when cel-shaded `<Outlines>` fit better than a full voxel set (`src/components/three/`).
  - **Determinism Rule:** Drive 100% of transforms, `CatmullRomCurve3` packet positions, springs, and camera orbits from `useCurrentFrame()` and `fps` — never mutate state inside R3F's `useFrame()`.
- **`continuous_world` (Supporting Accent — Cutaway 2D World + Path-Tracking Camera via `@remotion/paths`):**
  - Use selectively for 2D cross-section pipelines, supply chains, or circular capital flows (`src/components/continuous/`).
  - Assign the same `visuals.continuousWorld.worldId` across consecutive scenes when gliding seamlessly from Zone A -> Pipe (`followPath`) -> Zone B without hard cuts.

## 3. Author Storyboard JSON + 2–3 Viral Vertical Shorts
1. Create `src/storyboards/<slug>.storyboard.json` (`1920×1080`, `30fps`, balanced EN/ES syllable counts at ~2.3–3.0 syllables/sec).
2. Always include **2–3 standalone `shorts`** (`30–55s` each) reusing `sceneIds` from the main storyboard (`0` extra TTS calls). `src/Root.tsx` auto-registers `<CompPrefix>-EN/ES` (16:9) and `<CompPrefix>-<ShortId>-EN/ES` (9:16 `1080×1920`).

## 4. Synthesize Cached Voiceover Audio (Only When Narration Changes)
```bash
npm run generate:audio -- src/storyboards/<slug>.storyboard.json
```
- Never re-run `generate-audio.ts` when only tweaking visuals, camera paths, or 3D/SVG layouts.

## 5. Typecheck, Bundle & Visual QA Stills (16:9 + 9:16)
1. Validate types and bundle:
   ```bash
   npm run typecheck && npm run build
   ```
2. Render representative mid-scene QA stills across `svg_world`, `three_toon`, `voxel_world`, `continuous_world`, and vertical `9:16` Shorts:
   ```bash
   npx remotion still build <CompPrefix>-EN out/preview/<slug>-check.png --frame=90 --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
   ```
3. Visually inspect the rendered PNGs to verify zero text overlaps, crisp cel-shaded outlines, smooth camera framing, and clean Reels/Shorts safe zones (above bottom `360px`, away from right `140px`).
