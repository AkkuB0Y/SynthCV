import { describe, expect, it } from 'vitest'
import { Stabilizer } from './stabilizer.ts'

function fill(stabilizer: Stabilizer, value: number, count: number, start = 0): number {
  let committed: number | null = null
  for (let i = 0; i < count; i++) {
    committed = stabilizer.push(value, true, start + i)
  }
  return committed ?? -1
}

describe('Stabilizer', () => {
  it('does not commit until a value wins 6 of 8 frames', () => {
    const stabilizer = new Stabilizer()
    expect(fill(stabilizer, 4, 5)).toBe(-1)
    expect(stabilizer.push(4, true, 5)).toBe(4)
  })

  it('holds the last commit through unknown gestures', () => {
    const stabilizer = new Stabilizer()
    fill(stabilizer, 3, 6)
    expect(stabilizer.push(null, true, 6)).toBe(3)
    expect(stabilizer.push(null, true, 7)).toBe(3)
  })

  it('switches when a new value reaches 6 of the last 8 frames', () => {
    const stabilizer = new Stabilizer()
    fill(stabilizer, 4, 8)
    expect(fill(stabilizer, 3, 5, 8)).toBe(4)
    expect(stabilizer.push(3, true, 13)).toBe(3)
  })

  it('holds through a brief dropout', () => {
    const stabilizer = new Stabilizer()
    fill(stabilizer, 4, 6)
    expect(stabilizer.push(null, false, 5 + 300)).toBe(4)
  })

  it('emits a release after the absence timeout', () => {
    const stabilizer = new Stabilizer()
    fill(stabilizer, 4, 6)
    expect(stabilizer.push(null, false, 5 + 301)).toBeNull()
  })

  it('must re-accumulate votes after a release', () => {
    const stabilizer = new Stabilizer()
    fill(stabilizer, 4, 6)
    stabilizer.push(null, false, 5 + 301)
    expect(stabilizer.push(4, true, 400)).toBeNull()
    expect(fill(stabilizer, 4, 4, 401)).toBe(-1)
    expect(stabilizer.push(4, true, 405)).toBe(4)
  })
})
