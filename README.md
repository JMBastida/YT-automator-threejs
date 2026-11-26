# yt-tech-automator

**Automated bilingual (EN/ES) educational tech video pipeline built with Remotion, React Three Fiber, a procedural 3D Lego/voxel engine, and Gemini TTS.**

Turn a topic brief or YouTube reference video into studio-lit 16:9 explainers (`1920×1080 @ 30fps`) and native 9:16 vertical Shorts/Reels (`1080×1920 @ 30fps`)—complete with synchronized English & Spanish voiceovers, `.srt` subtitles, karaoke captions, synthesized UI sound effects, and deterministic 3D/2D motion graphics.

![Remotion](https://img.shields.io/badge/Remotion-4.0-0B84F3?style=flat-square&logo=react&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-R3F%20%2B%20Voxel%203D-000000?style=flat-square&logo=threedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Gemini](https://img.shields.io/badge/Audio-Gemini%20TTS%20%2B%20Local%20Draft-76B900?style=flat-square&logo=google&logoColor=white)

---

## Architecture Overview

```mermaid
flowchart LR
    A["Topic Brief or<br/>YouTube URL"] --> B["Research Extraction<br/>fetch-transcript / fetch-reference"]
    B --> C["Bilingual Storyboard JSON<br/>src/storyboards/*.storyboard.json"]
    C --> D["Audio & Alignment Pipeline<br/>Gemini TTS / Local Draft + Whisper"]
    D --> E["Cached Per-Scene WAVs,<br/>.srt & 30fps Lip-Sync JSON"]
    C --> F["Remotion Multi-Engine Renderer<br/>voxel_world · svg_world · continuous_world · three_toon"]
    E --> F
    F --> G["16:9 Explainers<br/>EN & ES MP4"]
    F --> H["9:16 Viral Shorts<br/>EN & ES MP4 (0 extra TTS)"]
```

---

## Key Features

- **Dual-Language Single Timeline (EN + ES):** Both English and Spanish compositions share the exact same visual timeline. Scene durations automatically sync to `max(durationEN, durationES) + 0.4s` padding so animations never cut off mid-sentence.
- **Zero-Token Vertical Shorts:** Define a `shorts` array inside any storyboard JSON to automatically register native `1080×1920` (9:16) compositions with karaoke `ViralCaptions`, top editorial hook banners, and Shorts/Reels UI safe zones—reusing cached per-scene `.wav` files with **0 additional TTS API calls**.
- **Hash-Cached Per-Scene Voiceovers:** `generate-audio.ts` synthesizes individual scene clips and tracks SHA-256 hashes of `(narration + voice + model + style)` in `audio-manifest.json`. Unchanged scenes are skipped automatically; target single scenes with `--scene <scene-id>`.
- **Free Local Draft Mode:** Iterate on pacing and visuals at zero API cost using `--provider draft` (`edge-tts` or native macOS `AVSpeechSynthesizer` via `scripts/macos-tts.swift`), then switch to **Gemini TTS** (`gemini-3.8-flash-tts`), **ElevenLabs**, or **Google Cloud TTS** for production renders.
- **Zero-Boilerplate Auto-Registration:** Dropping a new `.storyboard.json` in `src/storyboards/`, character preset in `src/characters/`, or 3D logo in `src/logos/` automatically registers it in Remotion Studio via Webpack `require.context`.
- **100% Frame-Deterministic Animation:** Every 3D camera curve, voxel character walk cycle, data-block stream, and SVG spring is driven strictly by Remotion's `useCurrentFrame()` and `fps`—no `useFrame()` delta drift and no `Math.random()`.
- **YouTube Research & Visual Beat Extraction:** Pull clean transcripts (`fetch-transcript`) or extract timestamped keyframes, contact sheets, and auto-matched character/logo presets (`fetch-reference`) from reference videos.

---

## Visual Rendering Engines

Each storyboard scene specifies an `engine` field so you can mix 3D worlds and 2D editorial cutaways inside the same video:

| Engine | Role | Highlights |
| :--- | :--- | :--- |
| **`voxel_world`** *(Primary)* | Procedural 3D Lego/voxel dioramas | 4-corner baked ambient occlusion greedy meshing, beveled brick-seam shaders, optional raised studs, Aerial Overview ↔ First-Person POV camera transitions, glowing `VoxelDataBlockStream` packets, articulated `VoxelCharacter` actors, and 3D `VoxelLogo` signage. |
| **`svg_world`** | Editorial 2D vector scenes | Dark studio aesthetic (`#0F1117` → `#161B26`), SVG film grain, `CameraRig` pan/zoom focuses, lip-synced `StickCharacter` narrator, animated counters, and 5 rotating archetypes (`kinetic_hook`, `full_canvas_metaphor`, `split_versus`, `timeline_track`, `presenter_breakdown`). |
| **`continuous_world`** | Seamless 2D cross-section worlds | `@remotion/paths` path-tracking camera following objects across multi-room cutaways. Consecutive scenes sharing the same `worldId` advance along one uninterrupted timeline without hard cuts. |
| **`three_toon`** | Stylized cel-shaded 3D cutaways | `@remotion/three` + R3F + Drei `<Outlines>` hardware silhouettes (GPU racks, TLS padlocks, security shields) rendered deterministically via ANGLE WebGL. |

---

## Prerequisites & Platform Setup

You need **Node.js `>= 20`**, **npm**, and **Git**. Installing **`ffmpeg`** and **`yt-dlp`** unlocks YouTube reference ingestion (`fetch-transcript` / `fetch-reference`) and EBU R128 loudness mastering (`postprocess`).

### macOS (Homebrew)

1. Install [Homebrew](https://brew.sh/) if you don't have it yet:
   ```bash
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
   ```
2. Install Node.js, `ffmpeg`, and `yt-dlp`:
   ```bash
   brew install node ffmpeg yt-dlp
   ```
3. *(Optional)* For free local `--provider draft` voiceovers and offline subtitle alignment:
   - Ensure Xcode Command Line Tools are installed (needed once to compile `scripts/macos-tts.swift`):
     ```bash
     xcode-select --install
     ```
   - Download macOS Premium voices in **System Settings → Accessibility → Spoken Content → System Voice → Manage Voices…**:
     - English: **Ava (Premium)**
     - Spanish: **Marisol (Premium)**
   - Or install Python tools for `edge-tts` / local `whisper` alignment:
     ```bash
     pip3 install edge-tts openai-whisper
     ```

### Windows (PowerShell + `winget`)

1. Open **PowerShell** and install Node.js LTS, Git, `ffmpeg`, and `yt-dlp`:
   ```powershell
   winget install OpenJS.NodeJS.LTS
   winget install Git.Git
   winget install Gyan.FFmpeg
   winget install yt-dlp.yt-dlp
   ```
   *(If you prefer Chocolatey: `choco install nodejs-lts git ffmpeg yt-dlp`.)*
2. **Restart PowerShell** after installation so `node`, `ffmpeg`, and `yt-dlp` are loaded into your `PATH`, then verify:
   ```powershell
   node -v
   ffmpeg -version
   yt-dlp --version
   ```
3. *(Optional)* Install local `whisper` for offline word-level subtitle alignment (requires Python 3.10+):
   ```powershell
   pip install openai-whisper
   ```
> **Windows TTS Note:** The default **`gemini`** provider (`GEMINI_API_KEY`), **`elevenlabs`**, **`google-cloud`**, and zero-cost **`placeholder`** timing tracks all work natively on Windows. The `--provider draft` local voiceover mode currently uses macOS `AVSpeechSynthesizer` / `afconvert` and is macOS-only.

### Linux (Ubuntu / Debian)

```bash
sudo apt update && sudo apt install -y ffmpeg yt-dlp
# Install Node.js 20+ via nvm or NodeSource, then optionally:
pip3 install openai-whisper
```

---

## Project Initialization & Quick Start

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd yt-tech-automator
npm install
```

### 2. Create `.env` and add your Gemini API Key

Copy the example environment file:

- **macOS / Linux:**
  ```bash
  cp .env.example .env
  ```
- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```

Get a Gemini API key from **Google AI Studio**:
1. Open [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and sign in with your Google account.
2. Click **Create API key** and copy the generated key.
3. Open `.env` and paste your key into `GEMINI_API_KEY`:

```env
# Required for Gemini TTS voiceovers, word-timing alignment, and optional storyboard/Imagen scripts
TTS_PROVIDER=gemini
GEMINI_API_KEY=AIzaSyYourActualKeyHere
GEMINI_TTS_MODEL=gemini-3.8-flash-tts
GEMINI_TTS_STYLE=podcast
GEMINI_VOICE_EN=es-es-assistant-3
GEMINI_VOICE_ES=es-es-assistant-3
```

> **Want to try the project without an API key first?**
> - All standalone demos (`VoxelWorldDemo`, `ContinuousWorldDemo`, `ThreeToonDemo`) work with **zero API keys**.
> - To test audio generation without Gemini: set `TTS_PROVIDER=draft` on **macOS**, or pass `--provider placeholder` on **Windows / Linux**.
> - Never commit `.env` — it is already listed in `.gitignore`.

### 3. Generate the UI sound-effects pack

Synthesizes `whoosh.wav`, `pop.wav`, `click.wav`, `chime.wav`, and `type.wav` into `public/sfx/` (pure Node.js, no external tools needed):

```bash
npm run generate:sfx
```

### 4. Verify & Launch Remotion Studio

Run a quick TypeScript check, then start the interactive Studio:

```bash
npm run typecheck
npm run studio
```

Open the local URL printed in the terminal (usually `http://localhost:3000`). You can immediately preview:
- Any of the included 16:9 explainers (`NvidiaCeoScandal-EN`, `PhpHttpsBug-ES`, etc.)
- Auto-registered 9:16 vertical Shorts (`NvidiaCeoScandal-scandal-short-EN`, etc.)
- Zero-token 3D/2D engine demos (`VoxelWorldDemo-16x9`, `ContinuousWorldDemo-16x9`, `ThreeToonDemo-16x9`)

To test a quick headless render right away (0 API calls):

```bash
npx remotion render src/index.ts VoxelWorldDemo-16x9 out/voxel-demo.mp4
```

---

## End-to-End Video Workflow

### Step 1: Research a Topic (Optional)

Extract a clean transcript from a YouTube reference video:

```bash
npm run fetch-transcript -- --url "https://www.youtube.com/watch?v=..."
```

Or extract the transcript **plus** timestamped keyframes, a `contact-sheet.jpg`, and auto-matched character/logo presets:

```bash
npm run fetch-reference -- --url "https://www.youtube.com/watch?v=..." --mode auto --max-frames 16
```

Outputs are saved to `research/<slug>.txt` (and `research/<slug>-beats/` when `--visuals` is enabled).

### Step 2: Author a Storyboard JSON

Create `src/storyboards/<slug>.storyboard.json` following the `Storyboard` schema in [`src/types/storyboard.ts`](src/types/storyboard.ts).

- Balance `narration.en` and `narration.es` syllable counts (~2.3–3.0 syllables/sec) for tight bilingual pacing.
- Add a `shorts` array referencing `sceneIds` (~30–55s) to automatically generate vertical 9:16 compositions.
- Optionally generate a starting draft with Gemini Structured Outputs:
  ```bash
  npm run generate:storyboard -- "How Modern NPUs Beat GPUs at Inference"
  ```

### Step 3: Synthesize Voiceovers, Subtitles & Lip-Sync Data

**Production audio (Gemini TTS — default, hash-cached):**

```bash
npm run generate:audio -- src/storyboards/<slug>.storyboard.json
```

**Free local draft audio (macOS AVSpeech / Edge TTS):**

```bash
npm run generate:audio -- src/storyboards/<slug>.storyboard.json --provider draft
```

Useful `generate:audio` flags:

| Flag | Description |
| :--- | :--- |
| `--provider <name>` | `gemini` (default), `draft`, `macos-say`, `edge-tts`, `placeholder`, `elevenlabs`, `google-cloud` |
| `--scene <scene-id>` | Re-synthesize only a single edited scene |
| `--force` | Bypass the SHA-256 cache and regenerate all scenes |
| `--voice-en <voice>` / `--voice-es <voice>` | Override configured voice names |
| `--style <tone>` | Override Gemini TTS delivery style (default: `podcast`) |

This writes:
- Per-scene clips & cache manifest: `public/audio/<slug>/<scene-id>-<lang>.wav` and `audio-manifest.json`
- Full concatenated tracks: `public/audio/<slug>-en.wav` & `public/audio/<slug>-es.wav`
- Subtitles & 30fps lip-sync amplitudes: `public/subtitles/<slug>-en.srt`, `<slug>-es.srt`, and `<slug>-timings.json`

### Step 4: Verify & Render

Run type checking:

```bash
npm run typecheck
```

Capture a verification still for any composition & frame:

```bash
npx remotion still src/index.ts NvidiaCeoScandal-EN out/preview/s1.png --frame=90
```

Render full 16:9 videos:

```bash
npx remotion render src/index.ts <CompPrefix>-EN out/<slug>-en.mp4
npx remotion render src/index.ts <CompPrefix>-ES out/<slug>-es.mp4
```

Batch-render vertical 9:16 Shorts:

```bash
# Render all Shorts across all storyboards (EN + ES)
npm run render:shorts

# Render Shorts for a single storyboard or language
npm run render:shorts -- --storyboard nvidia-ceo-scandal --lang en
```

Optional loudness normalization (`-16 LUFS` via `ffmpeg`):

```bash
npm run postprocess
```

---

## npm Scripts

| Script | Description |
| :--- | :--- |
| `npm run studio` / `npm run dev` | Start Remotion Studio for interactive previewing |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Bundle the Remotion project into `build/` |
| `npm run generate:audio -- <storyboard.json>` | Synthesize bilingual TTS clips, `.srt` files, and lip-sync timings |
| `npm run generate:sfx` | Generate procedural UI SFX pack in `public/sfx/` |
| `npm run render:shorts` | Batch-render 9:16 vertical Shorts into `out/shorts/` |
| `npm run render:en` / `render:es` / `render:both` | Render the sample `ai-token-poc` composition |
| `npm run fetch-transcript -- --url "<URL>"` | Extract clean YouTube transcript + metadata to `research/` |
| `npm run fetch-reference -- --url "<URL>"` | Extract transcript + keyframes + contact sheet to `research/` |
| `npm run generate:storyboard -- "<Topic>"` | Optional Gemini Structured Outputs storyboard generator |
| `npm run generate:asset -- --name ... --prompt ...` | Optional Google AI Studio Imagen illustration generator |
| `npm run postprocess` | Normalize audio loudness (`-16 LUFS`) with `ffmpeg` |

---

## Included Storyboards, Demos & Asset Libraries

### Storyboards (`src/storyboards/`)

| Storyboard File | Composition Prefix | Topic |
| :--- | :--- | :--- |
| `ai-token-poc.storyboard.json` | `ai-token-poc` | What is an AI Token? (Starter POC) |
| `nvidia-ceo-scandal.storyboard.json` | `NvidiaCeoScandal` | Nvidia CEO Scandal: Fired & Rehired in 11 Days (with Shorts) |
| `nvidia-crash-analysis.storyboard.json` | `NvidiaCrashAnalysis` | Why Did Nvidia Crash 48% After Record Earnings? |
| `php-https-bug.storyboard.json` | `PhpHttpsBug` | PHP Ignored HTTPS for 20 Years Because of One Capital Letter |

### Standalone Engine Demos (0 TTS Calls)

Available directly in Remotion Studio to inspect each rendering engine in 16:9 and 9:16:
- `VoxelWorldDemo-16x9` / `VoxelWorldDemo-9x16`
- `ContinuousWorldDemo-16x9` / `ContinuousWorldDemo-9x16`
- `ThreeToonDemo-16x9` / `ThreeToonDemo-9x16`

### Reusable 3D Voxel Presets

- **Characters (`src/characters/`):** `jensen-huang`, `colette-kress`, `steve-jobs`, `donald-trump`, `ai-engineer`, `datacenter-tech`, `php-maintainer`, `security-researcher`, `network-sniffer`
- **Brand Logos (`src/logos/`):** `nvidia`, `google`, `openai`, `tsmc`, `microsoft`, `apple`, `meta`, `anthropic`, `amd`, `php`

---

## Project Structure

```text
yt-tech-automator/
├── src/
│   ├── Root.tsx                        # Auto-registers 16:9, 9:16 Shorts, and engine demos
│   ├── index.ts                        # Remotion entry point
│   ├── types/storyboard.ts             # Core TypeScript schemas for scenes, audio & engines
│   ├── styles/theme.ts                 # Dark studio color palette & typography tokens
│   ├── storyboards/                    # *.storyboard.json files + auto-loader registry.ts
│   ├── characters/                     # Reusable 3D voxel character presets + registry.ts
│   ├── logos/                          # Reusable 3D voxel brand logo presets + registry.ts
│   ├── compositions/
│   │   ├── TechExplainer.tsx           # 16:9 bilingual timeline + seamless worldId continuity
│   │   ├── ShortExplainer.tsx          # 9:16 vertical Shorts composer + karaoke ViralCaptions
│   │   └── *Demo.tsx                   # Standalone engine verification compositions
│   ├── scenes/DynamicScene.tsx         # Multi-engine scene router
│   └── components/
│       ├── three/voxel/                # Procedural Lego/voxel 3D engine (voxCore, ground, characters, logos, sets)
│       ├── three/                      # Cel-shaded 3D toon stage & worlds
│       ├── continuous/                 # 2D cutaway worlds & @remotion/paths camera tracker
│       └── *.tsx                       # SceneContainer, CameraRig, StickCharacter, ViralCaptions, SVG worlds
├── scripts/
│   ├── generate-audio.ts               # Gemini / Draft / ElevenLabs / GCP TTS + caching + alignment
│   ├── generate-sfx.ts                 # Procedural WAV UI sound effects synthesizer
│   ├── render-shorts.ts                # Batch 9:16 Shorts renderer
│   ├── fetch-transcript.ts             # YouTube transcript & visual beat extractor
│   ├── macos-tts.swift                 # Native macOS AVSpeechSynthesizer helper
│   ├── postprocess-audio.ts            # ffmpeg EBU R128 loudness normalization
│   ├── generate-storyboard.ts          # Optional Gemini storyboard generator
│   └── generate-asset.ts               # Optional Imagen illustration generator
├── public/
│   ├── audio/                          # Generated per-scene & merged EN/ES WAV tracks
│   ├── subtitles/                      # Generated .srt subtitles & *-timings.json lip-sync data
│   ├── sfx/                            # UI SFX pack (whoosh, pop, click, chime, type)
│   └── assets/                         # Optional custom static images/SVGs
├── research/                           # Extracted YouTube research notes & visual beat sheets
├── AGENTS.md                           # AI agent workflow, motion-design rules & conventions
├── remotion.config.ts                  # Remotion renderer configuration (ANGLE OpenGL, yuv420p)
└── .env.example                        # Environment variable template
```

---

## Environment Variables

See [`.env.example`](.env.example) for the complete list. Never commit `.env` (already excluded in `.gitignore`).

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `TTS_PROVIDER` | `gemini` | Active TTS backend (`gemini`, `draft`, `macos-say`, `edge-tts`, `placeholder`, `elevenlabs`, `google-cloud`) |
| `GEMINI_API_KEY` | — | Google AI Studio API key for Gemini TTS, word-timing alignment, and optional storyboard/Imagen scripts |
| `GEMINI_TTS_MODEL` | `gemini-3.8-flash-tts` | Gemini TTS model ID |
| `GEMINI_TTS_STYLE` | `podcast` | Narration delivery tone |
| `GEMINI_VOICE_EN` / `GEMINI_VOICE_ES` | `es-es-assistant-3` | Prebuilt voice names for EN and ES |
| `GEMINI_TRANSCRIBE_MODEL` | `gemini-3.8-flash` | Model used for word-level subtitle alignment fallback |
| `AUDIO_SAMPLE_RATE` | `24000` | Output WAV sample rate (Hz) |
| `MACOS_VOICE_EN` / `MACOS_VOICE_ES` | `Ava` / `Marisol` | macOS `AVSpeechSynthesizer` voices for `--provider draft` |
| `EDGE_TTS_VOICE_EN` / `EDGE_TTS_VOICE_ES` | `en-US-AndrewNeural` / `es-ES-AlvaroNeural` | Edge TTS voices when `edge-tts` is installed |
| `ELEVENLABS_API_KEY` | — | Optional ElevenLabs API key + voice IDs |
| `GOOGLE_CLOUD_TTS_API_KEY` | — | Optional Google Cloud TTS API key + voice names |

---

## AI-Assisted Authoring

This repository is structured for interactive AI-agent production. See [`AGENTS.md`](AGENTS.md) and [`.agent/workflows/new-video.md`](.agent/workflows/new-video.md) for the complete creative workflow, anti-PowerPoint motion-design guidelines, voxel-first scene priorities, and strict determinism/caching rules.

---

## Troubleshooting

- **`ffmpeg` or `yt-dlp` not recognized (Windows):** After installing via `winget` or `choco`, close and reopen your terminal (and VS Code/IDE) so the updated system `PATH` is loaded. Verify with `ffmpeg -version` and `yt-dlp --version`.
- **Missing `GEMINI_API_KEY` error when running `generate:audio`:** Confirm `.env` exists in the repository root (not only `.env.example`) and contains a valid key from [Google AI Studio](https://aistudio.google.com/apikey), or run with `--provider draft` (macOS) / `--provider placeholder` (cross-platform).
- **WebGL / 3D scenes fail or look blank during headless render:** `remotion.config.ts` enables ANGLE (`Config.setChromiumOpenGlRenderer('angle')`) for consistent 3D rendering. If you want to target your locally installed Google Chrome explicitly:
  - **macOS:** `npx remotion render src/index.ts VoxelWorldDemo-16x9 out/demo.mp4 --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`
  - **Windows:** `npx remotion render src/index.ts VoxelWorldDemo-16x9 out/demo.mp4 --browser-executable="C:\Program Files\Google\Chrome\Application\chrome.exe"`
- **macOS `--provider draft` voice sounds robotic:** Download **Ava (Premium)** and **Marisol (Premium)** under **System Settings → Accessibility → Spoken Content → System Voice → Manage Voices…**, or install `edge-tts` via `pip3 install edge-tts`.
- **Re-generating audio unnecessarily:** You do **not** need to re-run `npm run generate:audio` when editing visuals, layouts, or animations. When narration text changes for one scene, use `--scene <scene-id>` so untouched scenes stay cached.
