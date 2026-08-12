import './style.css'
import { startVision } from './vision.ts'

const app = document.querySelector<HTMLDivElement>('#app')!

app.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <h1>synthcv</h1>
      <span id="fps" class="fps">FPS: --</span>
    </header>
    <div class="stage">
      <video id="webcam" playsinline autoplay muted></video>
      <canvas id="overlay" width="1280" height="720"></canvas>
    </div>
    <p id="status">Starting camera…</p>
  </div>
`

const status = document.querySelector<HTMLParagraphElement>('#status')!

void startVision({
  video: document.querySelector<HTMLVideoElement>('#webcam')!,
  canvas: document.querySelector<HTMLCanvasElement>('#overlay')!,
  fps: document.querySelector<HTMLElement>('#fps')!,
  status,
}).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  status.textContent = `Camera failed: ${message}`
})
