import './style.css'
import {
  releaseAll,
  setChord,
  setFilterCutoff,
  setMasterVolume,
  setWaveform,
  startAudio,
} from './audio.ts'
import { getExtendedFingers, patternToNumber } from './fingers.ts'
import { chordName, chordToMidiNotes, tonicMidi } from './music.ts'
import { Stabilizer } from './stabilizer.ts'
import { mountUi } from './ui.ts'
import { startVision, type HandPaint, type VisionHand } from './vision.ts'

const TYPE_NAMES = [
  '',
  'major',
  'minor',
  'maj7',
  'min7',
  'dominant7',
  'dim7',
  'aug',
  'add9',
  'power',
] as const

const app = document.querySelector<HTMLDivElement>('#app')!

const leftStab = new Stabilizer()
const rightStab = new Stabilizer()
let audioReady = false
let lastStability = 0
let lastVolume = Number.NaN
let lastFilter = Number.NaN
let lastWaveform = ''

const { elements, settings } = mountUi(app, {
  onSwapHandsChange() {
    leftStab.reset()
    rightStab.reset()
  },
})

lastStability = settings.stability

elements.startAudio.addEventListener('click', () => {
  void startAudio()
    .then(() => {
      audioReady = true
      setMasterVolume(settings.volume)
      setFilterCutoff(settings.filterCutoff)
      setWaveform(settings.waveform as 'fatsawtooth' | 'sawtooth' | 'square' | 'sine' | 'triangle')
      lastVolume = settings.volume
      lastFilter = settings.filterCutoff
      lastWaveform = settings.waveform
      elements.startAudio.disabled = true
      elements.startAudio.textContent = 'Audio on'
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error)
      elements.status.textContent = `Audio failed: ${message}`
    })
})

function formatRaw(value: number | null, present: boolean): string {
  if (!present) {
    return 'absent'
  }
  return value === null ? '—' : String(value)
}

function formatDegree(value: number | null): string {
  return value === null ? '—' : String(value)
}

function formatType(value: number | null): string {
  if (value === null) {
    return '—'
  }
  return `${value} · ${TYPE_NAMES[value]}`
}

function rawFromHand(hand: VisionHand | undefined, max: number): { raw: number | null; present: boolean } {
  if (!hand) {
    return { raw: null, present: false }
  }
  const number = patternToNumber(getExtendedFingers(hand.landmarks))
  if (number === null || number > max) {
    return { raw: null, present: true }
  }
  return { raw: number, present: true }
}

function assignHands(hands: VisionHand[], swap: boolean): { left?: VisionHand; right?: VisionHand } {
  const assigned: { left?: VisionHand; right?: VisionHand } = {}
  for (const hand of hands) {
    const isLeft = hand.handedness.toLowerCase() === 'left'
    const useLeft = swap ? !isLeft : isLeft
    if (useLeft) {
      assigned.left = hand
    } else {
      assigned.right = hand
    }
  }
  return assigned
}

function paintForHand(
  hand: VisionHand,
  assigned: { left?: VisionHand; right?: VisionHand },
  leftRead: { raw: number | null; present: boolean },
  rightRead: { raw: number | null; present: boolean },
): HandPaint {
  if (hand === assigned.left) {
    return { recognized: leftRead.raw !== null }
  }
  if (hand === assigned.right) {
    return { recognized: rightRead.raw !== null }
  }
  return { recognized: false }
}

void startVision(elements, {
  onFrame(hands, timestampMs) {
    if (settings.stability !== lastStability) {
      leftStab.setVoteCount(settings.stability)
      rightStab.setVoteCount(settings.stability)
      lastStability = settings.stability
    }

    if (audioReady) {
      if (settings.volume !== lastVolume) {
        setMasterVolume(settings.volume)
        lastVolume = settings.volume
      }
      if (settings.filterCutoff !== lastFilter) {
        setFilterCutoff(settings.filterCutoff)
        lastFilter = settings.filterCutoff
      }
      if (settings.waveform !== lastWaveform) {
        setWaveform(settings.waveform as 'fatsawtooth' | 'sawtooth' | 'square' | 'sine' | 'triangle')
        lastWaveform = settings.waveform
      }
    }

    const assigned = assignHands(hands, settings.swapHands)
    const leftRead = rawFromHand(assigned.left, 8)
    const rightRead = rawFromHand(assigned.right, 9)
    const degree = leftStab.push(leftRead.raw, leftRead.present, timestampMs)
    const type = rightStab.push(rightRead.raw, rightRead.present, timestampMs)

    elements.leftRaw.textContent = formatRaw(leftRead.raw, leftRead.present)
    elements.rightRaw.textContent = formatRaw(rightRead.raw, rightRead.present)
    elements.leftCommitted.textContent = formatDegree(degree)
    elements.rightCommitted.textContent = formatType(type)

    const midi = tonicMidi(settings.octave, settings.tonic)
    elements.chordName.textContent =
      degree !== null && type !== null ? chordName(midi, settings.mode, degree, type) : '—'

    if (audioReady) {
      if (degree !== null && type !== null) {
        setChord(chordToMidiNotes(midi, settings.mode, degree, type))
      } else {
        releaseAll()
      }
    }

    return hands.map((hand) => paintForHand(hand, assigned, leftRead, rightRead))
  },
}).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)
  elements.status.textContent = `Camera failed: ${message}`
})
