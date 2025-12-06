import { describe, it, expect } from 'vitest'
import { scorePHQ } from '../utils/phq'

describe('PHQ scoring', () => {
  it('scores zeros as 0', () => {
    expect(scorePHQ(Array(9).fill(0))).toBe(0)
  })

  it('scores maximum as 27', () => {
    expect(scorePHQ(Array(9).fill(3))).toBe(27)
  })

  it('partial inputs handled', () => {
    expect(scorePHQ([1, 2, 1])).toBe(4)
  })
})
