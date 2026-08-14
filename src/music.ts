export type Mode = 'major' | 'minor'

export const TONICS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

export function tonicMidi(octave: number, pitchClass: number): number {
  return octave * 12 + pitchClass + 12
}

const MAJOR_OFFSETS = [0, 2, 4, 5, 7, 9, 11] as const
const MINOR_OFFSETS = [0, 2, 3, 5, 7, 8, 10] as const

const CHORD_INTERVALS: Readonly<Record<number, readonly number[]>> = {
  1: [0, 4, 7, 12],
  2: [0, 3, 7, 12],
  3: [0, 4, 7, 11],
  4: [0, 3, 7, 10],
  5: [0, 4, 7, 10],
  6: [0, 3, 6, 9],
  7: [0, 4, 8],
  8: [0, 4, 7, 14],
  9: [0, 7, 12],
}

const CHORD_SUFFIX: Readonly<Record<number, string>> = {
  1: '',
  2: 'm',
  3: 'maj7',
  4: 'm7',
  5: '7',
  6: 'dim7',
  7: 'aug',
  8: 'add9',
  9: '5',
}

const NOTE_NAMES = TONICS

const DEGREE_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'I'] as const

const ROMAN_SUFFIX: Readonly<Record<number, string>> = {
  1: '',
  2: '',
  3: 'maj7',
  4: '7',
  5: '7',
  6: '°7',
  7: '+',
  8: 'add9',
  9: '5',
}

function isDegree(degree: number): boolean {
  return Number.isInteger(degree) && degree >= 1 && degree <= 8
}

function isType(type: number): boolean {
  return Number.isInteger(type) && type >= 1 && type <= 9
}

function rootMidi(tonicMidi: number, mode: Mode, degree: number): number {
  if (degree === 8) {
    return tonicMidi + 12
  }
  const offsets = mode === 'major' ? MAJOR_OFFSETS : MINOR_OFFSETS
  return tonicMidi + offsets[degree - 1]
}

function pitchClassName(midi: number): string {
  return NOTE_NAMES[((midi % 12) + 12) % 12]
}

function isMinorQuality(type: number): boolean {
  return type === 2 || type === 4 || type === 6
}

export function chordToMidiNotes(
  tonicMidi: number,
  mode: Mode,
  degree: number,
  type: number,
): number[] {
  if (!isDegree(degree) || !isType(type)) {
    return []
  }
  const root = rootMidi(tonicMidi, mode, degree)
  return CHORD_INTERVALS[type].map((interval) => root + interval)
}

/** Absolute name, e.g. Fmaj7 */
export function absoluteChordName(
  tonicMidi: number,
  mode: Mode,
  degree: number,
  type: number,
): string {
  if (!isDegree(degree) || !isType(type)) {
    return ''
  }
  const root = rootMidi(tonicMidi, mode, degree)
  return `${pitchClassName(root)}${CHORD_SUFFIX[type]}`
}

/** Roman numeral name, e.g. IVmaj7 / iv7 */
export function chordName(
  _tonicMidi: number,
  _mode: Mode,
  degree: number,
  type: number,
): string {
  if (!isDegree(degree) || !isType(type)) {
    return ''
  }
  const numeral = DEGREE_ROMAN[degree - 1]
  const base = isMinorQuality(type) ? numeral.toLowerCase() : numeral
  return `${base}${ROMAN_SUFFIX[type]}`
}
