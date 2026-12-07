import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// Guards for the design tokens (stage 13). The rules come from the plan:
// nothing bypasses tokens.css, text is at least 16px, contrast is AA, tap targets are 44px.

const SRC = join(process.cwd(), 'src');
const TOKENS = join(SRC, 'styles', 'tokens.css');

// Places that may hold a raw color or size. Every entry needs a reason.
const COLOR_EXCEPTIONS = new Set([
  'lib/image/browserImage.ts', // white canvas background: image data, not interface color
]);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function rel(file: string): string {
  return relative(SRC, file).split('\\').join('/');
}

const tokensCss = readFileSync(TOKENS, 'utf8');

function token(name: string): string {
  const match = new RegExp(`${name}:\\s*([^;]+);`).exec(tokensCss);
  if (!match?.[1]) throw new Error(`token ${name} not found`);
  return match[1].trim();
}

type Rgb = readonly [number, number, number];

function hexToRgb(hex: string): Rgb {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16)) as unknown as Rgb;
}

// Resolves a color token to an opaque RGB: follows var() aliases and blends a translucent
// "rgb(r g b / a%)" over the surface it sits on.
function resolve(name: string, surface?: Rgb): Rgb {
  const value = token(name);
  const alias = /^var\((--[a-z0-9-]+)\)$/.exec(value);
  if (alias?.[1]) return resolve(alias[1], surface);
  if (value.startsWith('#')) return hexToRgb(value);
  const rgba = /^rgb\((\d+) (\d+) (\d+) \/ (\d+)%\)$/.exec(value);
  if (!rgba || !surface) throw new Error(`cannot resolve ${name}: ${value}`);
  const alpha = Number(rgba[4]) / 100;
  return [1, 2, 3].map(
    (i, k) => alpha * Number(rgba[i]) + (1 - alpha) * surface[k]!,
  ) as unknown as Rgb;
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb
    .map((c) => c / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(fg: string, bg: string): number {
  const back = resolve(bg);
  const [hi, lo] = [luminance(resolve(fg, back)), luminance(back)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe('tokens: nothing bypasses tokens.css', () => {
  const sources = walk(SRC).filter(
    (file) => /\.(css|ts|tsx)$/.test(file) && file !== TOKENS && !/\.test\.tsx?$/.test(file),
  );

  it('has no raw colors outside tokens.css (except the documented places)', () => {
    const offenders: string[] = [];
    for (const file of sources) {
      if (COLOR_EXCEPTIONS.has(rel(file))) continue;
      const text = readFileSync(file, 'utf8');
      if (/#[0-9a-fA-F]{3,8}\b/.test(text) || /\brgba?\(|\bhsla?\(/.test(text))
        offenders.push(rel(file));
    }
    expect(offenders).toEqual([]);
  });

  it('has no inline color styles in components', () => {
    const offenders = sources
      .filter((file) => file.endsWith('.tsx'))
      .filter((file) => /style=\{\{[^}]*(color|background)/i.test(readFileSync(file, 'utf8')))
      .map(rel);
    expect(offenders).toEqual([]);
  });

  it('takes every font size from a token', () => {
    const offenders: string[] = [];
    for (const file of sources.filter((f) => f.endsWith('.css'))) {
      const text = readFileSync(file, 'utf8');
      for (const match of text.matchAll(/font-size:\s*([^;]+);/g)) {
        if (!/^var\(--font-size-[a-z-]+\)$/.test(match[1]!.trim()))
          offenders.push(`${rel(file)}: ${match[1]}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe('tokens: accessibility numbers', () => {
  // Body text is 16px or more. Smaller sizes are secondary text from the design (decision of
  // 2026-11-26, revised 2026-11-30 for «Ранковий туман»): labels 11, text 13 and 15, tags 12.
  // The 9px "newspaper" size is decorative and used only inside aria-hidden ornaments.
  const SECONDARY_SIZES = [
    '--font-size-caption',
    '--font-size-footnote',
    '--font-size-link',
    '--font-size-text-m',
    '--font-size-text-s',
    '--font-size-accent-s',
    '--font-size-label',
  ];
  const ORNAMENT_SIZES = ['--font-size-ornament'];

  it('keeps body and heading text at 16px or more', () => {
    const sizes = [...tokensCss.matchAll(/(--font-size-[a-z-]+):\s*([^;]+);/g)];
    expect(sizes.length).toBeGreaterThan(0);
    for (const [, name, value] of sizes) {
      expect(value!.trim().endsWith('rem')).toBe(true);
      if (SECONDARY_SIZES.includes(name!) || ORNAMENT_SIZES.includes(name!)) continue;
      expect(parseFloat(value!), name).toBeGreaterThanOrEqual(1);
    }
  });

  it('keeps secondary text at 11px or more', () => {
    for (const name of SECONDARY_SIZES) {
      expect(parseFloat(token(name)), name).toBeGreaterThanOrEqual(0.6875);
    }
  });

  it('keeps the tap target and the button at 44px or more', () => {
    expect(parseInt(token('--tap-target'), 10)).toBeGreaterThanOrEqual(44);
    expect(parseInt(token('--button-height'), 10)).toBeGreaterThanOrEqual(44);
  });

  // Every text/background pair the design allows. Apricot and lavender are never text colors.
  const TEXT_PAIRS: ReadonlyArray<readonly [string, string]> = [
    ['--color-text', '--color-bg'],
    ['--color-text-muted', '--color-bg'],
    ['--color-on-ink', '--color-ink'],
    ['--color-on-eucalyptus', '--color-eucalyptus'],
    ['--color-eucalyptus', '--color-paper'],
    ['--color-on-apricot', '--color-apricot'],
    ['--color-on-lavender', '--color-lavender'],
  ];

  it.each(TEXT_PAIRS)('text %s on %s has AA contrast (4.5:1)', (fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['--color-paper', '--color-apricot', '--color-lavender'])(
    'lines, controls and focus have 3:1 on %s',
    (surface) => {
      expect(contrast('--color-line', surface)).toBeGreaterThanOrEqual(3);
      expect(contrast('--color-focus', surface)).toBeGreaterThanOrEqual(3);
    },
  );

  it('never uses apricot or lavender as a text color on paper', () => {
    for (const name of ['--color-apricot', '--color-lavender']) {
      expect(contrast(name, '--color-paper')).toBeLessThan(4.5);
    }
    const textRoles = [...tokensCss.matchAll(/(--color-(?:text|on)[a-z-]*):\s*([^;]+);/g)];
    for (const [, role, value] of textRoles) {
      expect(value, role).not.toMatch(/apricot|lavender/);
    }
  });

  it('keeps the palette to five colors', () => {
    const hexes = new Set(tokensCss.match(/#[0-9a-f]{6}\b/gi)?.map((h) => h.toLowerCase()));
    expect(hexes.size).toBe(5);
  });
});

describe('tokens: one design system', () => {
  it('has no names of the old design (purple, blobs, glass, shadows)', () => {
    expect(tokensCss).not.toMatch(/--color-(purple|coral|blob|glass|veil)|--shadow-|--blob-/);
  });
});
