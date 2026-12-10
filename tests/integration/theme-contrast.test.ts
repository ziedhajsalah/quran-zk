import { DEFAULT_THEME, mergeMantineTheme } from '@mantine/core'
import { describe, expect, it } from 'vitest'
import { contrastRatio, hexRgb } from '../contrast'
import {
  appCssVariablesResolver,
  appTheme,
  componentTokens,
  gray,
  lightVariantColors,
  semanticColors,
} from '../../src/theme'

const theme = mergeMantineTheme(DEFAULT_THEME, appTheme)
const variables = appCssVariablesResolver(theme)
const textVariables = {
  light: [
    '--mantine-color-dimmed',
    '--mantine-color-placeholder',
    '--app-accent-text',
    '--mantine-color-gray-light-color',
  ],
  dark: [
    '--mantine-color-dimmed',
    '--mantine-color-placeholder',
    '--app-accent-text',
  ],
} as const

describe('secondary text semantics', () => {
  it.each([
    semanticColors.background,
    semanticColors.surface,
    semanticColors.surfaceContainerLow,
    semanticColors.surfaceContainerHigh,
    semanticColors.surfaceContainerHighest,
    semanticColors.surfaceDim,
    componentTokens.inputs.background,
    theme.colors.primary[0],
  ])('meets normal-text AA on light neutral surface %s', (background) => {
    for (const name of textVariables.light) {
      expect(
        contrastRatio(hexRgb(variables.light[name]), hexRgb(background)),
        name,
      ).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each([4, 5, 6, 7, 8])(
    'meets normal-text AA on dark surface %s',
    (shade) => {
      for (const name of textVariables.dark) {
        expect(
          contrastRatio(
            hexRgb(variables.dark[name]),
            hexRgb(theme.colors.dark[shade]),
          ),
          name,
        ).toBeGreaterThanOrEqual(4.5)
      }
    },
  )

  it('changes text/background semantics, not palette, border or disabled variables', () => {
    expect(theme.colors.gray).toEqual(gray)
    expect(gray[6]).toBe('#bec9be')
    expect(semanticColors.outline).toBe('#6f7a70')
    expect(semanticColors.outlineVariant).toBe('#bec9be')
    expect(variables.variables).toEqual({})
    for (const scheme of ['light', 'dark'] as const) {
      expect(Object.keys(variables[scheme]).sort()).toEqual(
        [
          '--app-input-background',
          '--app-page-background',
          ...textVariables[scheme],
          ...(scheme === 'light'
            ? [
                ...lightVariantColors.map(
                  (name) => `--mantine-color-${name}-light-color`,
                ),
                '--mantine-color-red-filled',
                '--mantine-color-red-filled-hover',
                '--mantine-color-error',
              ]
            : []),
        ].sort(),
      )
    }
    expect(variables.light['--app-page-background']).toBe(
      semanticColors.background,
    )
    expect(variables.dark['--app-page-background']).toBe(theme.colors.dark[7])
    expect(variables.dark['--app-input-background']).toBe(theme.colors.dark[6])
    expect(variables.dark['--mantine-color-dimmed']).toBe(theme.colors.dark[1])
  })
})

const rgb = (color: string) =>
  color.startsWith('#')
    ? hexRgb(color)
    : color.match(/\d+/g)!.slice(0, 3).map(Number)

describe('light variant status colors', () => {
  // The light variant fills with shade 6 at 10% over the surface below it.
  const tint = (shade: string, surface: string) =>
    hexRgb(shade).map((channel, index) =>
      Math.round(channel * 0.1 + hexRgb(surface)[index] * 0.9),
    )
  it.each(lightVariantColors)(
    '%s badge and alert text meets AA on its tint',
    (name) => {
      const text = variables.light[`--mantine-color-${name}-light-color`]
      for (const surface of ['#ffffff', semanticColors.background])
        expect(
          contrastRatio(rgb(text), tint(theme.colors[name][6], surface)),
          `${name} on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5)
    },
  )
})

describe('destructive actions and errors', () => {
  const white = hexRgb('#ffffff')
  it('keeps white text on filled red buttons at AA, hovered too', () => {
    for (const name of [
      '--mantine-color-red-filled',
      '--mantine-color-red-filled-hover',
    ] as const)
      expect(
        contrastRatio(white, rgb(variables.light[name])),
        name,
      ).toBeGreaterThanOrEqual(4.5)
  })
  it('keeps error and red menu text at AA on white and the page', () => {
    for (const surface of ['#ffffff', semanticColors.background]) {
      expect(
        contrastRatio(
          rgb(variables.light['--mantine-color-error']),
          hexRgb(surface),
        ),
      ).toBeGreaterThanOrEqual(4.5)
    }
  })
  // Red menu items use --mantine-color-red-text: the filled red above in the
  // light scheme and Mantine's red 4 in the dark one.
  it('keeps red menu text at AA on dark menus', () => {
    for (const surface of [theme.colors.dark[6], theme.colors.dark[7]])
      expect(
        contrastRatio(hexRgb(theme.colors.red[4]), hexRgb(surface)),
        surface,
      ).toBeGreaterThanOrEqual(4.5)
  })
})
