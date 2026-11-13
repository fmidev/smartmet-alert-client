/**
 * Contrast of the text colours on the warning level backgrounds (WCAG 2.1
 * criterion 1.4.3 requires 4.5:1 for normal text).
 *
 * The colours are read from the SCSS sources so the test fails when a colour
 * is changed to one that does not have enough contrast with its text.
 */

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const colorsScss = readFileSync(
  resolve(__dirname, '../../../src/scss/colors.scss'),
  'utf-8'
)

function scssColor(name: string): string {
  const match = new RegExp(`\\$${name}:\\s*(#[0-9a-fA-F]{3,6})\\s*;`).exec(
    colorsScss
  )
  if (!match) throw new Error(`Colour $${name} not found in colors.scss`)
  return match[1]!
}

function luminance(hex: string): number {
  const digits = hex.replace('#', '')
  const full =
    digits.length === 3
      ? digits
          .split('')
          .map((d) => d + d)
          .join('')
      : digits
  const [r, g, b] = [0, 2, 4].map((i) => {
    const channel = parseInt(full.substring(i, i + 2), 16) / 255
    return channel <= 0.03928
      ? channel / 12.92
      : Math.pow((channel + 0.055) / 1.055, 2.4)
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrastRatio(foreground: string, background: string): number {
  const l1 = luminance(foreground)
  const l2 = luminance(background)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

describe('Contrast of the texts on the warning level colours', () => {
  const black = scssColor('black')
  const white = scssColor('white')

  it.each([
    ['green', 'black'],
    ['yellow', 'black'],
    ['orange', 'black'],
    // Level 4 texts are white on the shadow red, see DaySmall and MapLarge
    ['red-shadow', 'white'],
  ])(
    '%s background with %s text has a contrast of at least 4.5:1',
    (background, text) => {
      const ratio = contrastRatio(
        text === 'black' ? black : white,
        scssColor(background)
      )
      expect(ratio).toBeGreaterThanOrEqual(4.5)
    }
  )

  it('documents that the map red is too dark for black and too light for white text', () => {
    const red = scssColor('red')
    expect(contrastRatio(black, red)).toBeLessThan(4.5)
    expect(contrastRatio(white, red)).toBeLessThan(4.5)
  })

  it('keeps the gray themes readable: white on black and black on the light grays', () => {
    expect(contrastRatio(white, '#000000')).toBeGreaterThanOrEqual(4.5)
    expect(
      contrastRatio(black, scssColor('variant-gray-dark'))
    ).toBeGreaterThanOrEqual(4.5)
    expect(
      contrastRatio(white, scssColor('variant-gray-darkest'))
    ).toBeGreaterThanOrEqual(4.5)
  })
})
