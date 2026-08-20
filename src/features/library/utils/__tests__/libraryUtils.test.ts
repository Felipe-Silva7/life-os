import { describe, it, expect } from 'vitest'

describe('Reading OS Utilities', () => {
  it('calculates reading completion percentage accurately', () => {
    const totalPages = 350
    const currentPage = 140
    const percent = Math.round((currentPage / totalPages) * 100)
    expect(percent).toBe(40)
  })

  it('estimates days to finish a book based on reading speed', () => {
    const totalPages = 300
    const currentPage = 100
    const avgPagesPerDay = 20

    const pagesLeft = totalPages - currentPage
    const daysToFinish = Math.ceil(pagesLeft / avgPagesPerDay)
    expect(daysToFinish).toBe(10)
  })
})
