import { CONFIG } from './config.ts'

export class Stabilizer {
  private bufferLength: number
  private voteCount: number
  private absenceTimeoutMs: number
  private buffer: (number | null)[] = []
  private committed: number | null = null
  private lastSeenAt: number | null = null

  constructor(options: Partial<typeof CONFIG.stabilizer> = {}) {
    this.bufferLength = options.bufferLength ?? CONFIG.stabilizer.bufferLength
    this.voteCount = options.voteCount ?? CONFIG.stabilizer.voteCount
    this.absenceTimeoutMs = options.absenceTimeoutMs ?? CONFIG.stabilizer.absenceTimeoutMs
  }

  setVoteCount(voteCount: number): void {
    this.voteCount = voteCount
    this.reset()
  }

  reset(): void {
    this.buffer = []
    this.committed = null
    this.lastSeenAt = null
  }

  push(raw: number | null, present: boolean, now: number): number | null {
    if (!present) {
      if (this.lastSeenAt !== null && now - this.lastSeenAt > this.absenceTimeoutMs) {
        this.reset()
      }
      return this.committed
    }

    this.lastSeenAt = now
    this.buffer.push(raw)
    if (this.buffer.length > this.bufferLength) {
      this.buffer.shift()
    }

    const winner = majorityVote(this.buffer, this.voteCount)
    if (winner !== null) {
      this.committed = winner
    }

    return this.committed
  }
}

function majorityVote(buffer: readonly (number | null)[], voteCount: number): number | null {
  const counts = new Map<number, number>()
  for (const value of buffer) {
    if (value === null) {
      continue
    }
    counts.set(value, (counts.get(value) ?? 0) + 1)
  }

  for (const [value, count] of counts) {
    if (count >= voteCount) {
      return value
    }
  }

  return null
}
