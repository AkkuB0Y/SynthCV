export const CONFIG = {
  mediapipe: {
    wasmUrl: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm',
    modelPath: '/models/hand_landmarker.task',
    numHands: 2,
    delegate: 'GPU' as const,
  },
  camera: {
    width: 1280,
    height: 720,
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
}
