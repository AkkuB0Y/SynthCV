import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import { CONFIG } from './config.ts'

export type VisionHand = {
  landmarks: Array<{ x: number; y: number; z: number }>
  handedness: string
}

export type VisionElements = {
  video: HTMLVideoElement
  canvas: HTMLCanvasElement
  status: HTMLElement
}

export type HandPaint = {
  recognized: boolean
}

export type VisionCallbacks = {
  onFrame?: (hands: VisionHand[], timestampMs: number) => HandPaint[] | void
}

const COLOR_OK = { stroke: '#4ade80', fill: '#bbf7d0' }
const COLOR_BAD = { stroke: '#f87171', fill: '#fecaca' }

let rafId = 0
let landmarker: HandLandmarker | null = null
let stream: MediaStream | null = null

export function stopVision(): void {
  cancelAnimationFrame(rafId)
  rafId = 0
  landmarker?.close()
  landmarker = null
  stream?.getTracks().forEach((track) => track.stop())
  stream = null
}

async function createLandmarker(delegate: 'GPU' | 'CPU'): Promise<HandLandmarker> {
  const wasm = await FilesetResolver.forVisionTasks(CONFIG.mediapipe.wasmUrl)
  return HandLandmarker.createFromOptions(wasm, {
    baseOptions: {
      modelAssetPath: CONFIG.mediapipe.modelPath,
      delegate,
    },
    runningMode: 'VIDEO',
    numHands: CONFIG.mediapipe.numHands,
  })
}

function drawFrame(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  hands: VisionHand[],
  paints: HandPaint[],
): void {
  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return
  }

  const { width, height } = canvas
  ctx.setTransform(-1, 0, 0, 1, width, 0)
  ctx.drawImage(video, 0, 0, width, height)

  ctx.lineWidth = Math.max(2, width / 400)

  for (let i = 0; i < hands.length; i++) {
    const hand = hands[i].landmarks
    const colors = paints[i]?.recognized ? COLOR_OK : COLOR_BAD
    ctx.strokeStyle = colors.stroke
    ctx.fillStyle = colors.fill

    for (const connection of HandLandmarker.HAND_CONNECTIONS) {
      const start = hand[connection.start]
      const end = hand[connection.end]
      ctx.beginPath()
      ctx.moveTo(start.x * width, start.y * height)
      ctx.lineTo(end.x * width, end.y * height)
      ctx.stroke()
    }

    for (const point of hand) {
      ctx.beginPath()
      ctx.arc(point.x * width, point.y * height, Math.max(3, width / 250), 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

export async function startVision(
  elements: VisionElements,
  callbacks: VisionCallbacks = {},
): Promise<void> {
  stopVision()
  elements.status.textContent = 'Starting camera…'

  stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      width: { ideal: CONFIG.camera.width },
      height: { ideal: CONFIG.camera.height },
      facingMode: 'user',
    },
  })

  elements.video.srcObject = stream
  await elements.video.play()

  elements.status.textContent = 'Loading hand model…'
  try {
    landmarker = await createLandmarker(CONFIG.mediapipe.delegate)
  } catch {
    landmarker = await createLandmarker('CPU')
  }

  let lastVideoTime = -1

  const loop = (): void => {
    rafId = requestAnimationFrame(loop)
    if (!landmarker || elements.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      return
    }

    if (elements.video.currentTime === lastVideoTime) {
      return
    }
    lastVideoTime = elements.video.currentTime

    const timestampMs = performance.now()
    const result = landmarker.detectForVideo(elements.video, timestampMs)

    const hands: VisionHand[] = []
    for (let i = 0; i < result.landmarks.length; i++) {
      const label = result.handedness[i]?.[0]?.categoryName
      if (!label) {
        continue
      }
      hands.push({ landmarks: result.landmarks[i], handedness: label })
    }

    const paints = callbacks.onFrame?.(hands, timestampMs) ?? hands.map(() => ({ recognized: false }))
    drawFrame(elements.canvas, elements.video, hands, paints)

    const handCount = hands.length
    elements.status.textContent =
      handCount === 0 ? 'Show your hands to the camera' : `Tracking ${handCount} hand${handCount === 1 ? '' : 's'}`
  }

  elements.status.textContent = 'Show your hands to the camera'
  loop()
}
