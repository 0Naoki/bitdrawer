/**
 * 文字の大きさと角の丸みの検査。
 *
 * - `font-size` と `border-radius` は、`src/styles/theme.css` の段階の変数（`--font-*`・`--radius-*`）だけで書く
 * - 使っている段階の変数が定義されている（CSS は未定義の変数を黙って無視し、大きさが親と同じになる）
 *
 * 1px 違いの大きさが画面ごとに増え、小見出しが親の見出しより大きくなるような逆転が起きないようにする。
 */
import { describe, expect, it } from 'vitest';

const styles = import.meta.glob<string>('./styles/*.css', { query: '?raw', import: 'default', eager: true });
const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** 段階の変数を使わずに書いてよい値。どちらも新しい大きさを作らない */
const KEYWORDS = new Set(['inherit', '0']);

/** 段階の変数を使っていない宣言。`font` の一括指定は、大きさを決めない `inherit` だけを認める */
function offScale(css: string): string[] {
  return [...withoutComments(css).matchAll(/(?<![\w-])(font-size|font|border(?:-(?:top|bottom|start|end)-(?:left|right|start|end))?-radius)\s*:\s*([^;}]+)/g)]
    .filter(([, property = '', raw = '']) => {
      const value = raw.trim();
      if (KEYWORDS.has(value)) return false;
      const scale = property === 'font-size' ? /^var\(--font-[\w]+\)$/ : /^var\(--radius-[\w]+\)$/;
      return property === 'font' || !scale.test(value);
    })
    .map(([declaration]) => declaration.trim());
}

const theme = withoutComments(styles['./styles/theme.css'] ?? '');
const pixels = (prefix: string) =>
  [...theme.matchAll(new RegExp(`(--${prefix}-\\w+):\\s*(\\d+)px;`, 'g'))].map((m) => [m[1] ?? '', Number(m[2])] as const);

describe('文字の大きさと角の丸みの段階', () => {
  it.each(Object.keys(styles))('段階の変数だけを使う：%s', (path) => {
    expect(offScale(styles[path] ?? ''), 'theme.css の --font-*・--radius-* のうち、役割の合うものを使う').toEqual([]);
  });

  it('使っている段階の変数は、すべて theme.css にある', () => {
    const defined = new Set([...pixels('font'), ...pixels('radius')].map(([name]) => name));
    const used = Object.values(styles).flatMap((css) => [...withoutComments(css).matchAll(/var\((--(?:font|radius)[\w-]*)/g)].map((m) => m[1] ?? ''));
    expect(used.length).toBeGreaterThan(0);
    expect([...new Set(used)].filter((name) => !defined.has(name))).toEqual([]);
  });

  it('段階は小さい順に並び、最小の文字は 12px', () => {
    for (const prefix of ['font', 'radius']) {
      const sizes = pixels(prefix).map(([, size]) => size);
      expect(sizes).toEqual([...new Set(sizes)].sort((a, b) => a - b));
    }
    expect(pixels('font')[0]?.[1]).toBe(12);
  });

  it('検査の仕方：直書きを見つけ、変数・inherit・コメントは見逃す', () => {
    expect(offScale('.a { font-size: 11.5px; } .b { border-radius: 3px } .c { font: 12px/1 sans-serif; } .d { border-top-left-radius: 2px; } .e { font-size: 1.17em; }')).toEqual([
      'font-size: 11.5px', 'border-radius: 3px', 'font: 12px/1 sans-serif', 'border-top-left-radius: 2px', 'font-size: 1.17em',
    ]);
    expect(offScale('/* font-size: 11px; */ .a { font-size: var(--font-sm); font: inherit; font-family: var(--mono); } .b { border-radius: 0; --font-sm: 13px; }')).toEqual([]);
  });
});
