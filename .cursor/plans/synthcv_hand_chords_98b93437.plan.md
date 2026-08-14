---
name: synthcv hand chords
overview: A browser app where the left hand's finger count picks a scale degree (1-8) and the right hand's finger count picks a chord type (1-9), producing a sustained chord in a manually selected key. Built in six small, independently verifiable phases with the tricky parts (finger counting, music theory) isolated as pure, unit-tested functions.
todos:
  - id: scaffold
    content: "Phase 0: Vite + vanilla-ts scaffold, add @mediapipe/tasks-vision, tone, vitest, create stub modules, download hand_landmarker.task into public/models/"
    status: completed
  - id: vision
    content: "Phase 1: webcam via getUserMedia, HandLandmarker in video mode with pinned WASM CDN, RAF loop with currentTime guard, mirrored canvas overlay with landmark dots and FPS counter"
    status: completed
  - id: logic
    content: "Phase 2: pure fingers.ts (rotation-invariant extension tests, 5-bit pattern to number 1-9) and music.ts (key + degree + type to MIDI notes, chord name), with passing vitest tests"
    status: completed
  - id: stabilizer
    content: "Phase 3: stabilizer.ts majority vote over 8-frame ring buffer plus 300ms absence release; wire vision to logic and show raw/committed counts and chord name on screen, still silent"
    status: completed
  - id: audio
    content: "Phase 4: audio.ts PolySynth into filter/reverb/limiter, Start audio button calling Tone.start(), sustained chord with voice-leading note diffing on change"
    status: completed
  - id: ui
    content: "Phase 5: control panel for tonic, mode, octave, waveform, cutoff, volume, swap hands, stability window; chord banner and on-screen finger cheat sheet"
    status: completed
  - id: polish
    content: "Phase 6: colour landmarks by recognition state, README with setup and gesture tables, then optional extensions"
    status: completed
isProject: false
---

# synthcv: play chords with your hands on webcam

## Stack decisions (settled)

- Browser app, Vite + vanilla TypeScript. No React: the detection loop is a `requestAnimationFrame` loop with mutable state, and vanilla avoids stale-closure and re-render bugs that trip up small models.
- Vision: `@mediapipe/tasks-vision@1.0.1` `HandLandmarker`, `runningMode: "video"`, `numHands: 2`, GPU delegate. Main thread is fine at this scale; skip web workers.
- Audio: `tone@15.1.22` `PolySynth`, sustain mode (chord holds while the gesture is held).
- Pin the WASM CDN to the exact version, never `@latest`: `FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm")`.
- Vendor the model into `public/models/hand_landmarker.task` (from `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`) so it works offline.

## Pipeline

```mermaid
flowchart LR
  cam[Webcam video] --> lm[HandLandmarker<br/>21 landmarks x 2 hands]
  lm --> hd[Assign hands<br/>left / right]
  hd --> fx[Finger extension<br/>5-bit pattern]
  fx --> num[Pattern to number<br/>1-9]
  num --> stab[Stabilizer<br/>majority vote over 8 frames]
  stab --> chord[Key + degree + type<br/>to MIDI notes]
  chord --> audio[PolySynth<br/>voice-leading sustain]
  lm --> draw[Canvas overlay]
```

## The finger-counting scheme

Extended fingers become a 5-bit pattern in the order `[thumb, index, middle, ring, pinky]`. All nine patterns are distinct, so a lookup table is enough:

- `1` = index only -> `01000`
- `2` = index, middle -> `01100`
- `3` = index, middle, ring -> `01110`
- `4` = index, middle, ring, pinky -> `01111`
- `5` = all five (open palm) -> `11111`
- `6` = thumb only -> `10000`
- `7` = thumb, index -> `11000`
- `8` = thumb, index, middle -> `11100`
- `9` = thumb, index, middle, ring -> `11110`

Left hand reads `1-8` (scale degree); `9` on the left is ignored. Right hand reads `1-9` (chord type). Any pattern not in the table (e.g. a fist, or index+pinky) yields `null`, which holds the last committed value rather than cutting sound.

Extension tests must be rotation-invariant, so do not compare raw `y` values. Landmark indices are wrist `0`, thumb `1-4`, index `5-8`, middle `9-12`, ring `13-16`, pinky `17-20`.

- Index/middle/ring/pinky: extended when `dist(wrist, tip) > dist(wrist, pip) * threshold` (start `threshold = 1.05`).
- Thumb curls sideways, so that test fails. Use `dist(thumbTip, pinkyMcp) > dist(thumbIp, pinkyMcp)` instead.
- Use the 3D `x, y, z` from `result.landmarks` for these distances.

## Music theory

- Key = tonic pitch class + mode. Diatonic semitone offsets from the tonic: major `[0,2,4,5,7,9,11]`, natural minor `[0,2,3,5,7,8,10]`. Degree `8` is the octave, `+12`.
- Root MIDI = `tonicMidi + offset[degree - 1]`, with degree 8 special-cased to `tonicMidi + 12`.
- Chord type is chosen explicitly by the right hand and is independent of the key's diatonic quality (this is what "any chord in a key" means here). Intervals from the root:
  - `1` major `[0,4,7]`
  - `2` minor `[0,3,7]`
  - `3` maj7 `[0,4,7,11]`
  - `4` min7 `[0,3,7,10]`
  - `5` dominant7 `[0,4,7,10]`
  - `6` dim `[0,3,6]`
  - `7` aug `[0,4,8]`
  - `8` add9 `[0,4,7,14]`
  - `9` power `[0,7,12]`
- Default `tonicMidi = 48` (C3). Also emit a display name like `Fmaj7 (degree 4)`.

## Two known gotchas to handle explicitly

1. **Handedness is inverted.** MediaPipe labels handedness assuming a mirrored (selfie) image, so with a raw webcam feed its `"Left"` is usually the user's right hand. Do not reason about it; read `result.handedness[i][0].categoryName`, and put a **Swap hands** checkbox in the UI so it can be fixed empirically in one click.
2. **Frame-to-frame flicker** is what makes these projects feel broken. Never drive audio from a raw per-frame count. Every count goes through the stabilizer in Phase 3 first.

## Phases

Each phase ends in a running app you can check in the browser before moving on.

### Phase 0 - Scaffold
`npm create vite@latest . -- --template vanilla-ts`, then add `@mediapipe/tasks-vision`, `tone`, and `vitest`. Add `"test": "vitest run"` to scripts. Create `src/vision.ts`, `src/fingers.ts`, `src/music.ts`, `src/stabilizer.ts`, `src/audio.ts`, `src/ui.ts`, `src/main.ts` as stubs. Download the model into `public/models/`.
Done when `npm run dev` serves a blank page with no console errors.

### Phase 1 - Camera and landmarks, no sound
`src/vision.ts`: `getUserMedia({ video: { width: 1280, height: 720 } })`, create the `HandLandmarker`, run a RAF loop calling `detectForVideo(video, performance.now())`. Guard with `if (video.currentTime !== lastVideoTime)` so the same frame is never fed twice (MediaPipe throws on non-monotonic timestamps). Draw the video and landmark dots to a canvas with `ctx.scale(-1, 1)` for a mirror view, plus an FPS counter.
Done when both hands show tracked dots at a stable 25-30 fps.

### Phase 2 - Pure logic plus tests
`src/fingers.ts`: `getExtendedFingers(landmarks): boolean[]` and `patternToNumber(pattern): number | null` using the table above. `src/music.ts`: `chordToMidiNotes(tonicMidi, mode, degree, type): number[]` and `chordName(...): string`.
Write `src/fingers.test.ts` and `src/music.test.ts`. For fingers, hand-write 2-3 small landmark fixtures (open palm, index only, fist). For music, assert concrete values: C major degree 5 type 5 -> G7 -> `[55,59,62,65]`.
Done when `npm run test` is green. Nothing is wired into the UI yet.

### Phase 3 - Stabilizer and live readout, still silent
`src/stabilizer.ts`: a class holding a ring buffer of the last 8 raw values per hand. Commit a new value only when it appears in at least 6 of the last 8 frames; otherwise keep the previous commit. If a hand is absent for more than 300 ms, emit `null` (a release signal). This ~250 ms window is the app's dominant latency and should be a tunable constant.
Wire vision -> hands -> fingers -> stabilizer and render a large on-screen readout: raw per-hand counts, committed counts, and the resulting chord name.
Done when holding up 4 fingers on the left and 3 on the right reliably reads `degree 4, maj7` with no flicker, and the swap-hands toggle corrects the assignment.

### Phase 4 - Audio
`src/audio.ts`: `Tone.PolySynth` (`fatsawtooth`, long release) -> `Tone.Filter` lowpass -> `Tone.Reverb` -> `Tone.Limiter` -> destination. A **Start audio** button calls `await Tone.start()`; browsers block audio without a user gesture.
Sustain with voice leading: keep a `Set` of currently sounding MIDI notes. On chord change, `triggerRelease` only the notes that left and `triggerAttack` only the notes that entered. Do not call `releaseAll` then re-attack, which clicks and kills the drone feel. On the release signal from Phase 3, release everything.
Done when moving your fingers morphs a held chord smoothly with no clicks.

### Phase 5 - Controls and layout
`src/ui.ts`: tonic dropdown (C through B), mode toggle (major/minor), octave, waveform, filter cutoff, master volume, swap hands, and a stability-window slider. Lay it out as a dark side panel next to the video with a chord-name banner and a small always-visible cheat sheet of the two finger tables so you don't have to memorize them.
Done when the key can be changed mid-drone and the chord follows.

### Phase 6 - Polish and optional extensions
Colour landmark dots green when a hand's gesture is recognized and red when it is not, so failures are self-explanatory. Then optionally: hand height controls filter cutoff or volume; a wrist-distance strum trigger; inversions via hand rotation; MIDI out through the Web MIDI API; a chord-progression recorder.

## Guidance for the implementing model

- Keep `fingers.ts`, `music.ts`, and `stabilizer.ts` free of DOM and audio imports. They are pure and tested; everything else is glue.
- Tuning constants (extension threshold, buffer length, vote count, absence timeout) belong in one exported `CONFIG` object, not scattered as literals.
- Do not skip Phase 3's readout. Debugging detection and audio at the same time is the main way this project stalls.