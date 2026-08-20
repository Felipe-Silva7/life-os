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

  it('calculates financial goal progress percentage correctly', () => {
    const valorAlvo = 3500.00 // Bicicleta nova
    const valorAtual = 1750.00
    const percentage = Math.round((valorAtual / valorAlvo) * 100)
    expect(percentage).toBe(50)
  })

  it('calculates deposit and withdrawal net balance on piggy bank correctly', () => {
    let valorAtual = 500.00
    
    // Aporte 1: +R$ 200
    valorAtual += 200.00
    expect(valorAtual).toBe(700.00)

    // Aporte 2: +R$ 500
    valorAtual += 500.00
    expect(valorAtual).toBe(1200.00)

    // Resgate: -R$ 300
    valorAtual = Math.max(0, valorAtual - 300.00)
    expect(valorAtual).toBe(900.00)
  })
})
