import { describe, expect, it } from 'vitest'
import { chordName, chordToMidiNotes, tonicMidi } from './music.ts'

describe('chordToMidiNotes', () => {
  it('builds G7 as C major degree 5 type 5', () => {
    expect(chordToMidiNotes(tonicMidi(3, 0), 'major', 5, 5)).toEqual([55, 59, 62, 65])
  })

  it('builds a C major triad on degree 1', () => {
    expect(chordToMidiNotes(48, 'major', 1, 1)).toEqual([48, 52, 55])
  })

  it('builds Fmaj7 as C major degree 4 type 3', () => {
    expect(chordToMidiNotes(48, 'major', 4, 3)).toEqual([53, 57, 60, 64])
  })

  it('treats degree 8 as the tonic an octave up', () => {
    expect(chordToMidiNotes(48, 'major', 8, 9)).toEqual([60, 67, 72])
  })

  it('uses the minor scale for the root, not the chord quality', () => {
    expect(chordToMidiNotes(57, 'minor', 3, 1)).toEqual([60, 64, 67])
  })

  it('returns no notes for out-of-range gestures', () => {
    expect(chordToMidiNotes(48, 'major', 0, 1)).toEqual([])
    expect(chordToMidiNotes(48, 'major', 1, 10)).toEqual([])
  })
})

describe('chordName', () => {
  it('names Fmaj7 from C major degree 4 type 3', () => {
    expect(chordName(48, 'major', 4, 3)).toBe('Fmaj7 (degree 4)')
  })

  it('names a G7 and a power chord', () => {
    expect(chordName(48, 'major', 5, 5)).toBe('G7 (degree 5)')
    expect(chordName(48, 'major', 1, 9)).toBe('C5 (degree 1)')
  })

  it('returns an empty string for invalid input', () => {
    expect(chordName(48, 'major', 9, 1)).toBe('')
  })
})

describe('tonicMidi', () => {
  it('maps octave and pitch class to midi', () => {
    expect(tonicMidi(3, 0)).toBe(48)
    expect(tonicMidi(4, 7)).toBe(67)
  })
})
