import { CONFIG } from './config.ts'
import { TONICS, type Mode } from './music.ts'

export type AppSettings = {
  tonic: number
  mode: Mode
  octave: number
  waveform: string
  filterCutoff: number
  volume: number
  swapHands: boolean
  stability: number
}

export type UiElements = {
  video: HTMLVideoElement
  canvas: HTMLCanvasElement
  status: HTMLElement
  chordName: HTMLElement
  leftRaw: HTMLElement
  leftCommitted: HTMLElement
  rightRaw: HTMLElement
  rightCommitted: HTMLElement
  startAudio: HTMLButtonElement
}

const WAVEFORMS = ['fatsawtooth', 'sawtooth', 'square', 'sine', 'triangle'] as const

function tonicOptions(): string {
  return TONICS.map((name, i) => `<option value="${i}">${name}</option>`).join('')
}

function waveformOptions(): string {
  return WAVEFORMS.map((name) => `<option value="${name}">${name}</option>`).join('')
}

export function mountUi(
  root: HTMLElement,
  callbacks: { onSwapHandsChange?: () => void } = {},
): { elements: UiElements; settings: AppSettings } {
  root.innerHTML = `
    <div class="shell">
      <div id="chord-name" class="chord-name">—</div>
      <div class="stage">
        <video id="webcam" playsinline autoplay muted></video>
        <canvas id="overlay" width="1280" height="720"></canvas>
      </div>
      <div class="readout">
        <div class="hand-readout">
          <h2>Left · degree</h2>
          <p>raw <span id="left-raw">—</span></p>
          <p>committed <span id="left-committed">—</span></p>
        </div>
        <div class="hand-readout">
          <h2>Right · type</h2>
          <p>raw <span id="right-raw">—</span></p>
          <p>committed <span id="right-committed">—</span></p>
        </div>
      </div>
      <div class="controls">
        <section class="panel-section">
          <h2>Key</h2>
          <label class="field">
            <span>Tonic</span>
            <select id="tonic">${tonicOptions()}</select>
          </label>
          <label class="field">
            <span>Mode</span>
            <select id="mode">
              <option value="major">major</option>
              <option value="minor">minor</option>
            </select>
          </label>
          <label class="field">
            <span>Octave</span>
            <input id="octave" type="range" min="2" max="5" step="1" value="3" />
            <output id="octave-value">3</output>
          </label>
        </section>
        <section class="panel-section">
          <h2>Sound</h2>
          <label class="field">
            <span>Waveform</span>
            <select id="waveform">${waveformOptions()}</select>
          </label>
          <label class="field">
            <span>Filter</span>
            <input id="filter" type="range" min="200" max="8000" step="50" value="${CONFIG.audio.filterFrequency}" />
            <output id="filter-value">${CONFIG.audio.filterFrequency} Hz</output>
          </label>
          <label class="field">
            <span>Volume</span>
            <input id="volume" type="range" min="-30" max="0" step="1" value="-6" />
            <output id="volume-value">-6 dB</output>
          </label>
          <button id="start-audio" type="button" class="start-audio">Start audio</button>
        </section>
        <section class="panel-section">
          <h2>Hands</h2>
          <label class="field checkbox">
            <input id="swap-hands" type="checkbox" checked />
            <span>Swap hands</span>
          </label>
          <label class="field">
            <span>Stability</span>
            <input id="stability" type="range" min="4" max="8" step="1" value="${CONFIG.stabilizer.voteCount}" />
            <output id="stability-value">${CONFIG.stabilizer.voteCount} / 8</output>
          </label>
        </section>
      </div>
      <p id="status">Starting camera…</p>
    </div>
  `

  const settings: AppSettings = {
    tonic: 0,
    mode: 'major',
    octave: 3,
    waveform: 'fatsawtooth',
    filterCutoff: CONFIG.audio.filterFrequency,
    volume: -6,
    swapHands: true,
    stability: CONFIG.stabilizer.voteCount,
  }

  const tonic = root.querySelector<HTMLSelectElement>('#tonic')!
  const mode = root.querySelector<HTMLSelectElement>('#mode')!
  const octave = root.querySelector<HTMLInputElement>('#octave')!
  const octaveValue = root.querySelector<HTMLOutputElement>('#octave-value')!
  const waveform = root.querySelector<HTMLSelectElement>('#waveform')!
  const filter = root.querySelector<HTMLInputElement>('#filter')!
  const filterValue = root.querySelector<HTMLOutputElement>('#filter-value')!
  const volume = root.querySelector<HTMLInputElement>('#volume')!
  const volumeValue = root.querySelector<HTMLOutputElement>('#volume-value')!
  const swapHands = root.querySelector<HTMLInputElement>('#swap-hands')!
  const stability = root.querySelector<HTMLInputElement>('#stability')!
  const stabilityValue = root.querySelector<HTMLOutputElement>('#stability-value')!

  tonic.addEventListener('change', () => {
    settings.tonic = Number(tonic.value)
  })
  mode.addEventListener('change', () => {
    settings.mode = mode.value as Mode
  })
  octave.addEventListener('input', () => {
    settings.octave = Number(octave.value)
    octaveValue.textContent = octave.value
  })
  waveform.addEventListener('change', () => {
    settings.waveform = waveform.value
  })
  filter.addEventListener('input', () => {
    settings.filterCutoff = Number(filter.value)
    filterValue.textContent = `${filter.value} Hz`
  })
  volume.addEventListener('input', () => {
    settings.volume = Number(volume.value)
    volumeValue.textContent = `${volume.value} dB`
  })
  swapHands.addEventListener('change', () => {
    settings.swapHands = swapHands.checked
    callbacks.onSwapHandsChange?.()
  })
  stability.addEventListener('input', () => {
    settings.stability = Number(stability.value)
    stabilityValue.textContent = `${stability.value} / 8`
  })

  return {
    settings,
    elements: {
      video: root.querySelector<HTMLVideoElement>('#webcam')!,
      canvas: root.querySelector<HTMLCanvasElement>('#overlay')!,
      status: root.querySelector<HTMLElement>('#status')!,
      chordName: root.querySelector<HTMLElement>('#chord-name')!,
      leftRaw: root.querySelector<HTMLElement>('#left-raw')!,
      leftCommitted: root.querySelector<HTMLElement>('#left-committed')!,
      rightRaw: root.querySelector<HTMLElement>('#right-raw')!,
      rightCommitted: root.querySelector<HTMLElement>('#right-committed')!,
      startAudio: root.querySelector<HTMLButtonElement>('#start-audio')!,
    },
  }
}
