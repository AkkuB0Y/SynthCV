import { CONFIG } from './config.ts'

export type Landmark = {
  x: number
  y: number
  z: number
}

const WRIST = 0
const THUMB_IP = 3
const THUMB_TIP = 4
const PINKY_MCP = 17

const FINGER_JOINTS = [
  { pip: 6, tip: 8 },
  { pip: 10, tip: 12 },
  { pip: 14, tip: 16 },
  { pip: 18, tip: 20 },
] as const

const PATTERN_TO_NUMBER: Readonly<Record<string, number>> = {
  '01000': 1,
  '01100': 2,
  '01110': 3,
  '01111': 4,
  '11111': 5,
  '10000': 6,
  '11000': 7,
  '11100': 8,
  '11110': 9,
}

function dist(a: Landmark, b: Landmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
}

function isThumbExtended(landmarks: readonly Landmark[]): boolean {
  const tipToPinky = dist(landmarks[THUMB_TIP], landmarks[PINKY_MCP])
  const ipToPinky = dist(landmarks[THUMB_IP], landmarks[PINKY_MCP])
  return tipToPinky > ipToPinky
}

function isFingerExtended(landmarks: readonly Landmark[], pip: number, tip: number): boolean {
  const wrist = landmarks[WRIST]
  return dist(wrist, landmarks[tip]) > dist(wrist, landmarks[pip]) * CONFIG.fingers.extensionThreshold
}

/** Returns [thumb, index, middle, ring, pinky]. */
export function getExtendedFingers(landmarks: readonly Landmark[]): boolean[] {
  if (landmarks.length < 21) {
    return [false, false, false, false, false]
  }

  return [
    isThumbExtended(landmarks),
    ...FINGER_JOINTS.map(({ pip, tip }) => isFingerExtended(landmarks, pip, tip)),
  ]
}

export function patternToNumber(pattern: readonly boolean[]): number | null {
  if (pattern.length !== 5) {
    return null
  }
  const key = pattern.map((extended) => (extended ? '1' : '0')).join('')
  return PATTERN_TO_NUMBER[key] ?? null
}
