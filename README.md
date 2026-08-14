# synthcv

Play chords live with your hands on a webcam. Left hand picks the scale degree; right hand picks the chord type. The held chord sustains and morphs as your gestures change.

## Setup

```bash
npm install
npm run dev
```

Open the local URL, allow the camera, then click **Start audio**.

## How it works

1. MediaPipe Hand Landmarker tracks both hands.
2. Extended fingers map to a number (1–9).
3. A short majority-vote stabilizer removes flicker.
4. Degree + type + selected key become MIDI notes, played with Tone.js.

Green landmarks mean a recognized gesture; red means the hand is tracked but the finger pattern is unknown.

## Gestures

### Left hand · scale degree (1–8)

| # | Fingers |
| --- | --- |
| 1 | index |
| 2 | index, middle |
| 3 | index, middle, ring |
| 4 | index, middle, ring, pinky |
| 5 | open palm (all five) |
| 6 | thumb |
| 7 | thumb, index |
| 8 | thumb, index, middle |

Degree 8 is the tonic an octave up. Left-hand pattern 9 is ignored.

### Right hand · chord type (1–9)

| # | Type |
| --- | --- |
| 1 | major |
| 2 | minor |
| 3 | maj7 |
| 4 | min7 |
| 5 | dominant7 |
| 6 | dim7 |
| 7 | aug |
| 8 | add9 |
| 9 | power chord |

The chord banner uses Roman numerals for the degree (`I`–`VII`, octave as `I`) with quality suffixes (`iv7`, `V7`, `IVmaj7`, etc.).

## Controls

- **Key:** tonic, major/minor mode, octave
- **Sound:** waveform, filter cutoff, volume
- **Hands:** swap hands (MediaPipe labels are often mirrored), stability (higher = less flicker, more lag)

## Scripts

```bash
npm run dev
npm run test
npm run build
```

## Optional extensions

- Hand height → filter cutoff or volume
- Wrist-distance strum trigger
- Inversions from hand rotation
- MIDI out via Web MIDI
- Chord-progression recorder
