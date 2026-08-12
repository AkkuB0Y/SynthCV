import {
  Filter,
  Frequency,
  Limiter,
  PolySynth,
  Reverb,
  Synth,
  getDestination,
  now,
  start,
} from 'tone'
import { CONFIG } from './config.ts'

let synth: PolySynth<Synth> | null = null
let filter: Filter | null = null
const sounding = new Set<number>()

function midiToNote(midi: number): string {
  return Frequency(midi, 'midi').toNote()
}

function midiToNotes(midiNotes: readonly number[]): string[] {
  return midiNotes.map(midiToNote)
}

export async function startAudio(): Promise<void> {
  await start()
  if (synth) {
    return
  }

  synth = new PolySynth(Synth, {
    oscillator: { type: 'fatsawtooth' },
    envelope: CONFIG.audio.envelope,
    volume: -6,
  })

  filter = new Filter({
    type: 'lowpass',
    frequency: CONFIG.audio.filterFrequency,
    rolloff: -24,
  })
  const reverb = new Reverb({
    decay: CONFIG.audio.reverbDecay,
    wet: CONFIG.audio.reverbWet,
  })
  await reverb.generate()

  const limiter = new Limiter(-1)
  synth.chain(filter, reverb, limiter, getDestination())

  synth.triggerAttackRelease(midiToNotes([48, 52, 55]), '8n', now())
}

export function setMasterVolume(db: number): void {
  if (synth) {
    synth.volume.value = db
  }
}

export function setFilterCutoff(hz: number): void {
  if (filter) {
    filter.frequency.value = hz
  }
}

export function setWaveform(type: 'fatsawtooth' | 'sawtooth' | 'square' | 'sine' | 'triangle'): void {
  synth?.set({ oscillator: { type } })
}

export function setChord(notes: readonly number[]): void {
  if (!synth || notes.length === 0) {
    return
  }

  const next = new Set(notes)
  const toRelease: number[] = []
  const toAttack: number[] = []

  for (const note of sounding) {
    if (!next.has(note)) {
      toRelease.push(note)
    }
  }
  for (const note of next) {
    if (!sounding.has(note)) {
      toAttack.push(note)
    }
  }

  if (toRelease.length > 0) {
    synth.triggerRelease(midiToNotes(toRelease))
  }
  if (toAttack.length > 0) {
    synth.triggerAttack(midiToNotes(toAttack))
  }

  sounding.clear()
  for (const note of next) {
    sounding.add(note)
  }
}

export function releaseAll(): void {
  if (!synth || sounding.size === 0) {
    return
  }
  synth.triggerRelease(midiToNotes([...sounding]))
  sounding.clear()
}
