import { describe, it, expect } from 'vitest'
import { scoreGAD } from '../utils/gad'

describe('GAD scoring', () => {
  it('scores zeros as 0', () => {
    expect(scoreGAD(Array(7).fill(0))).toBe(0)
  })

  it('scores maximum as 21', () => {
    expect(scoreGAD(Array(7).fill(3))).toBe(21)
  })
})
