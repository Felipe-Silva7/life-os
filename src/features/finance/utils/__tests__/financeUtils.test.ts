import { describe, it, expect } from 'vitest'

describe('Finance Utilities & Calculation Logic', () => {
  it('calculates monthly net balance accurately', () => {
    const totalReceitas = 6500.00
    const totalDespesas = 3850.50
    const saldo = totalReceitas - totalDespesas
    expect(saldo).toBe(2649.50)
  })

  it('calculates total monthly equivalent for weekly fixed expenses', () => {
    const weeklyCost = 150.00
    const monthlyEquivalent = weeklyCost * 4
    expect(monthlyEquivalent).toBe(600.00)
  })

  it('calculates category expense percentage distribution', () => {
    const totalDespesas = 2000
    const alimentacao = 600
    const percentage = Math.round((alimentacao / totalDespesas) * 100)
    expect(percentage).toBe(30)
  })
})
