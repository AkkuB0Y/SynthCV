export const CONFIG = {
  mediapipe: {
    wasmUrl: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm',
    modelPath: '/models/hand_landmarker.task',
    numHands: 2,
    delegate: 'GPU' as const,
  },
  camera: {
    width: 1600,
    height: 900,
  },
  fingers: {
    extensionThreshold: 1.05,
  },
  stabilizer: {
    bufferLength: 8,
    voteCount: 6,
    absenceTimeoutMs: 300,
  },
  music: {
    defaultTonicMidi: 48,
  },
  audio: {
    filterFrequency: 2000,
    reverbDecay: 2,
    reverbWet: 0.25,
    envelope: {
      attack: 0.05,
      decay: 0.2,
      sustain: 0.8,
      release: 1.5,
    },
  },
}
