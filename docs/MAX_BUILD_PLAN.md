# MAX Build Plan — Technical Audit and Delivery Gates

## Product target

Build MAX as a script-to-finished-film operator for the owner's YouTube storytelling channel. The user supplies a script; MAX prepares a scene plan, generates or sources visuals, creates narration and sound, edits and assembles the timeline, performs quality checks, and exports a reviewable MP4. The user retains final approval and uploads manually.

Target export profile (requirements, not yet verified): 1920x1080, 16:9, 24 fps, H.264 MP4 with AAC audio. A production may take multiple sessions; all stages must be resumable and must not claim background work unless a persistent worker actually exists.

## Non-negotiable constraints

- Android-phone-first control surface; do not assume the user owns a laptop.
- Free-first. No paid provider call, subscription, API spend, or cloud deployment without a clear opt-in.
- No fake progress, simulated media, or slideshow presented as cinematic AI footage.
- No final/done status until file existence, container decode, audio/video stream, duration, dimensions, frame rate, and playback checks pass.
- User reviews and approves final video; no automatic YouTube upload.
- Preserve media provenance and licensing evidence; flag uncertain rights rather than promising monetization.
- Secrets must never be committed or exposed in logs.

## Audit findings from current repository (code inspection only; not runtime verification)

1. The repository is a Node.js 3.0.0 app with Express dashboard, SQLite, Playwright/Chromium, FFmpeg, AI provider integrations, YouTube API integration, and a test suite.
2. Existing pipeline includes script/strategy, thumbnail/SEO, production, narration, scene review/repair, captions, audio mastering, resumable jobs, MP4 export and manual approval.
3. `utils/video-providers.js` has hosted adapters (Seedance/Replicate, MiniMax H3, Google Omni, Kling, Wan) and a local slideshow provider. Provider availability depends on credentials; slideshow is not equivalent to generated cinematic footage.
4. `.env.example` shows multiple cloud API keys and paid video provider options. Local/zero-key options are documented for some text/TTS paths, but local models require compute/runtime that cannot be assumed on an Android phone.
5. README documents Node 20+, Chromium and FFmpeg. Dockerfile is Linux-oriented; this does not prove native Android installation or operation.
6. README/docs describe scene review, resumability, evidence and export, but each claim still needs runtime tests on the actual deployment.
7. Current CI workflow is configured for Node 20, lint and tests. At audit time, no workflow-run evidence was obtained; do not treat CI as passing.
8. The fork was previously compared with upstream and found five commits behind at that comparison point. Do not merge upstream blindly; inspect the intervening diff and run regression tests first.

## Build phases and acceptance gates

### Phase 1 — Baseline and safety
- Record exact branch/commit and upstream delta.
- Run lint and complete tests in a supported Node 20 environment.
- Inventory generation stages, job persistence, output paths, and provider selection.
- Add a free-first mode that refuses billable providers unless a separate explicit per-job opt-in is present.
- Add a truthful capability/readiness report that distinguishes code-present, configured, tested, and verified.

Acceptance: reproducible CI results; no paid call in default mode; tests prove simulated output cannot be marked final.

### Phase 2 — Script-to-scene production
- Add script import, validation, scene breakdown, continuity bible, character/location/prop reference sheets, shot list, and scene-level prompts.
- Persist each scene and its inputs/outputs so a job can resume after interruption.
- Track character continuity references and flag scenes that drift; do not claim perfect consistency.

Acceptance: a sample script creates an editable scene plan with stable IDs and resumable state.

### Phase 3 — Media and narration
- Separate generated AI video, licensed stock, user-provided assets, and slideshow placeholders in the data model and UI.
- Make source, license, provider, model, generation time, and cost status visible for every asset.
- Add a local/no-cost route where technically possible; explicitly report when phone-only compute cannot run it.
- Paid generation remains disabled unless the user opts in.

Acceptance: each scene has a real, rights-labelled visual or a blocking missing-media state; narration is present or clearly blocked.

### Phase 4 — Editing and final render
- Build a deterministic timeline with scene order, trims, transitions, narration, ambience, music ducking, captions and end cards.
- Enforce 1920x1080, 16:9 and 24 fps only when the chosen media and renderer can produce it; otherwise report actual output specs.
- Render to a temporary file, validate with FFprobe/FFmpeg decode, then atomically promote to final.
- Preserve previous good export if a rebuild fails.

Acceptance: final MP4 passes container, stream, duration, resolution, frame-rate, audio and decode checks.

### Phase 5 — Review delivery and Android operation
- Provide a simple mobile dashboard with script input, progress, blockers, scene preview, final preview and download.
- Support secure remote access only with authentication; do not expose an unauthenticated public dashboard.
- Add resumable checkpoints and explicit pause/resume controls.

Acceptance: user can operate the full workflow from Android browser and download the verified MP4.

## Known blockers / open verification

- Runtime environment for the user's Android phone is not established. The current Docker/Node/Chromium/FFmpeg stack is not proof of phone-native support.
- Free AI video generation with cinematic quality and long duration is not established. Local slideshow is a fallback, not an acceptable substitute for the requested film.
- API pricing, provider quotas, regional availability and model IDs must be verified before enabling a provider.
- Character consistency and final render quality require sample-film tests, not documentation claims.
- This plan does not assert that MAX is already built or that any end-to-end video has been generated.

## Next engineering actions

1. Execute baseline CI/tests and capture actual results.
2. Inspect and test the existing video assembly and job recovery paths.
3. Review the five-commit upstream delta and cherry-pick/merge only after compatibility checks.
4. Implement the free-first and media-provenance safeguards before expanding generation features.
5. Build a short end-to-end proof film, then scale duration only after output validation.


## CI activation check
Repository Actions were enabled by the owner on 2026-12-23. A fresh branch push is used to verify that the CI workflow starts; this note is not evidence that tests passed.
