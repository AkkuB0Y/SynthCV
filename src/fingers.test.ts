import { describe, expect, it } from 'vitest'
import { getExtendedFingers, patternToNumber, type Landmark } from './fingers.ts'

function pt(x: number, y: number, z = 0): Landmark {
  return { x, y, z }
}

function makeHand(extended: {
  thumb: boolean
  index: boolean
  middle: boolean
  ring: boolean
  pinky: boolean
}): Landmark[] {
  const landmarks: Landmark[] = Array.from({ length: 21 }, () => pt(0, 0))
  landmarks[0] = pt(0, 0)

  landmarks[1] = pt(-0.05, 0.02)
  landmarks[2] = pt(-0.08, 0.06)
  if (extended.thumb) {
    landmarks[3] = pt(-0.12, 0.1)
    landmarks[4] = pt(-0.16, 0.14)
  } else {
    landmarks[3] = pt(-0.08, 0.06)
    landmarks[4] = pt(0.02, 0.05)
  }

  const fingers = [
    { mcp: 5, pip: 6, dip: 7, tip: 8, x: -0.03, on: extended.index },
    { mcp: 9, pip: 10, dip: 11, tip: 12, x: 0, on: extended.middle },
    { mcp: 13, pip: 14, dip: 15, tip: 16, x: 0.03, on: extended.ring },
    { mcp: 17, pip: 18, dip: 19, tip: 20, x: 0.06, on: extended.pinky },
  ]

  for (const finger of fingers) {
    landmarks[finger.mcp] = pt(finger.x, 0.08)
    landmarks[finger.pip] = pt(finger.x, 0.14)
    landmarks[finger.dip] = pt(finger.x, finger.on ? 0.18 : 0.1)
    landmarks[finger.tip] = pt(finger.x, finger.on ? 0.22 : 0.05)
  }

  return landmarks
}

describe('getExtendedFingers', () => {
  it('detects an open palm', () => {
    expect(
      getExtendedFingers(
        makeHand({ thumb: true, index: true, middle: true, ring: true, pinky: true }),
      ),
    ).toEqual([true, true, true, true, true])
  })

  it('detects index only', () => {
    expect(
      getExtendedFingers(
        makeHand({ thumb: false, index: true, middle: false, ring: false, pinky: false }),
      ),
    ).toEqual([false, true, false, false, false])
  })

  it('detects a fist', () => {
    expect(
      getExtendedFingers(
        makeHand({ thumb: false, index: false, middle: false, ring: false, pinky: false }),
      ),
    ).toEqual([false, false, false, false, false])
  })

  it('returns all closed when landmarks are missing', () => {
    expect(getExtendedFingers([])).toEqual([false, false, false, false, false])
  })
})

describe('patternToNumber', () => {
  it('maps the american and european counting patterns', () => {
    expect(patternToNumber([false, true, false, false, false])).toBe(1)
    expect(patternToNumber([false, true, true, false, false])).toBe(2)
    expect(patternToNumber([false, true, true, true, false])).toBe(3)
    expect(patternToNumber([false, true, true, true, true])).toBe(4)
    expect(patternToNumber([true, true, true, true, true])).toBe(5)
    expect(patternToNumber([true, false, false, false, false])).toBe(6)
    expect(patternToNumber([true, true, false, false, false])).toBe(7)
    expect(patternToNumber([true, true, true, false, false])).toBe(8)
    expect(patternToNumber([true, true, true, true, false])).toBe(9)
  })

  it('returns null for fists and unknown shapes', () => {
    expect(patternToNumber([false, false, false, false, false])).toBeNull()
    expect(patternToNumber([false, true, false, false, true])).toBeNull()
    expect(patternToNumber([true])).toBeNull()
  })
})
