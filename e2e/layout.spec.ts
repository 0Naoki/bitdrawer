/**
 * 部品の配置（欄の上端・サイドバー・スマートフォンの表）。計算後のスタイルではなく、画面での位置と大きさを確かめる。
 *
 * 回帰テストとして残す検証（docs/TESTING.md の「既知不具合を守るテスト」で、このファイルが担当）。
 * テストを移動・統合するときは、ここに挙げた入力とアサーションを削らずに引き継ぐ。
 *
 * - [R063] 画面の配置：左右に並べた入力と出力の欄の上端がそろうこと、JSON整形のコピー・保存と「サンプル」「クリア」が右端にそろうこと、欄の外に見出しがない大きな入力欄に見出しが付くこと、一覧の下のほうのツールを URL から開いても
 *   サイドバーで選択中の項目が見えること、分類の側の項目を押しても一覧がお気に入りまで戻らないこと、
 *   サイドバーの保存の説明は畳み、全消去の影響はいつも見せること、
 *   スマートフォンで証明書・ハッシュ・JWT の表の値が項目名の下に広く表示され、表として読み上げられること
 * - [R064] 操作する部品：全ツールで押せる範囲が 24px 四方以上（スマートフォンの幅では主な部品の高さが 44px 以上、入力欄の文字が 16px 以上）で、
 *   文字の大きさが決めた6段階だけで、画面が横にはみ出さないこと、キーボードで選んだ部品の枠がどの種類でも同じで、切り替えボタンでも切り取られないこと
 */
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { TOOLS, sampleButton, settleRendering } from './app';

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error('要素が表示されていません');
  return box;
};

const SPLIT_TOOLS = [
  ['json', 1], ['csv', 1], ['base64', 1], ['regex', 2], ['diff', 1],
] as const;

for (const [id, rows] of SPLIT_TOOLS) {
  test(`左右に並べた欄の上端がそろう：${id}`, async ({ page }) => {
    await page.goto(`./#/${id}`);
    const splits = page.locator('.split');
    await expect(splits).toHaveCount(rows);
    await page.getByRole('button', { name: 'サンプル', exact: true }).click();
    for (let i = 0; i < rows; i++) {
      const fields = splits.nth(i).locator('.code');
      await expect(fields).toHaveCount(2);
      /** 計算の結果が出ると下の欄の位置が動くため、左右を同じ時点で測る */
      const { right, down } = await fields.evaluateAll(([a, b]) => {
        const [left, other] = [a!.getBoundingClientRect(), b!.getBoundingClientRect()];
        return { right: other.x - left.x, down: Math.abs(other.y - left.y) };
      });
      expect(right).toBeGreaterThan(0);
      expect(down).toBeLessThan(1);
    }
  });
}

const TITLED_INPUTS = [
  { id: 'count', buttons: [], title: 'テキスト' },
  { id: 'subnet', buttons: ['重複チェック'], title: 'CIDR の一覧（1行に1つ。後ろに名前を書けます）' },
  { id: 'subnet', buttons: ['分割', '必要なホスト数で割り当て（VLSM）'], title: 'サブネットの名前と必要なホスト数（1行に1つ）' },
] as const;

for (const { id, buttons, title } of TITLED_INPUTS) {
  test(`入力した後も、何の欄かが見出しで分かる：${title}`, async ({ page }) => {
    await page.goto(`./#/${id}`);
    for (const name of buttons) await page.getByRole('button', { name, exact: true }).click();
    await page.getByRole('textbox', { name: title, exact: true }).fill('10.0.0.0/24');
    await expect(page.locator('.pane-head').filter({ hasText: title })).toBeVisible();
  });
}

test('JSON整形のコピーと保存は、出力の見出しの右端に並ぶ', async ({ page }) => {
  await page.goto('./#/json');
  const output = await boxOf(page.getByRole('textbox', { name: '出力', exact: true }));
  const copy = await boxOf(page.getByRole('button', { name: 'コピー', exact: true }));
  const save = await boxOf(page.getByRole('button', { name: '全文を保存', exact: true }));
  expect(Math.abs(copy.x + copy.width - (output.x + output.width))).toBeLessThan(1);
  expect(copy.x - (save.x + save.width)).toBeLessThan(10);
});

test('サイドバー：一覧の下のほうのツールを開いても、選択中の項目が見える', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('./#/cert');
  const nav = page.getByRole('navigation', { name: 'ツール一覧' });
  const active = nav.getByRole('link', { name: '証明書デコーダー', exact: true });
  await expect(active).toHaveAttribute('aria-current', 'page');
  /** スクロール位置は端数で止まることがあるため、全体ではなく9割で確かめる */
  await expect(active).toBeInViewport({ ratio: 0.9 });

  /** お気に入りに入れると、同じツールが一覧の先頭と分類の2か所に並ぶ。分類の側を押しても、先頭まで戻さない */
  await page.getByRole('button', { name: 'お気に入り' }).click();
  await nav.getByRole('link', { name: 'ハッシュ生成', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('ハッシュ生成');
  await active.last().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('証明書デコーダー');
  await settleRendering(page);
  await expect(active.last()).toBeInViewport({ ratio: 0.9 });
});

test('サイドバー：保存の説明は畳み、全消去の影響はいつも見せる', async ({ page }) => {
  await page.goto('./');
  const detail = page.getByText('明示的に破棄するときは全消去を使ってください', { exact: false });
  await expect(detail).toBeHidden();
  await expect(page.getByRole('button', { name: '保存データをすべて消去', exact: true })).toHaveAccessibleDescription('開いている別タブの入力と編集履歴も破棄します。');
  await expect(page.getByText('開いている別タブの入力と編集履歴も破棄します。', { exact: true })).toBeVisible();
  const toggle = page.getByRole('button', { name: '入力は外部に送信しません（詳細）', exact: true });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(detail).toBeVisible();
});

/** [ツール, 行の項目名, 値の列が表の幅に占める割合の下限]。JWT の日時は、右にエポック秒が並ぶぶん狭い */
const STACKED_ROWS = [
  ['cert', /^シリアル番号/, 0.7],
  ['hash', /^SHA-512/, 0.7],
  ['jwt', /^有効期限/, 0.6],
  ['jwt', /^sub/, 0.9],
] as const;

for (const [id, name, share] of STACKED_ROWS) {
  test(`スマートフォン：値の長い表は、値を項目名の下に広く表示する：${id} ${name.source}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`./#/${id}`);
    await page.getByRole('button', { name: 'サンプル', exact: true }).click();
    /** 表の role が残り、行と項目名・値の対応を読み上げられる */
    const row = page.getByRole('row', { name });
    await expect(row).toHaveCount(1);
    await settleRendering(page);
    const header = await boxOf(row.getByRole('rowheader'));
    const value = await boxOf(row.getByRole('cell').first());
    const table = await boxOf(page.getByRole('table').filter({ has: row }));
    expect(value.y).toBeGreaterThanOrEqual(header.y + header.height);
    expect(value.width).toBeGreaterThan(table.width * share);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

/** 本文の操作する部品のうち、大きさか文字が決まりより小さいもの。チェックボックスとファイルの入力は、押せる範囲（ラベル）の大きさで比べる */
const smallControls = (page: Page, mobile: boolean) => page.evaluate((isMobile) => {
  /** 数が多く並ぶため、44px の対象にしない部品（ARCHITECTURE.md の「操作する部品」） */
  const DENSE = '.bit, .json-tree-toggle, .json-tree-actions .btn';
  /** 文章や表の中のリンクの形のボタンは 24px 以上だけを求める */
  const INLINE = '.link-btn:not(.pane-actions .link-btn, .field-label .link-btn, .tag .link-btn)';
  const problems: string[] = [];
  for (const control of document.querySelectorAll<HTMLElement>('main :is(button, select, input, textarea, summary)')) {
    const target = control.matches('[type=checkbox], [type=file]') ? control.closest('label') ?? control : control;
    const { width, height } = target.getBoundingClientRect();
    if (width <= 1 || height <= 1) continue;
    const name = `${control.getAttribute('aria-label') ?? target.textContent?.trim().slice(0, 20)}（${control.className || control.tagName}）${Math.round(width)}x${Math.round(height)}`;
    /** 端数の丸めで 23.99px などになることがある */
    const least = isMobile && !control.matches(DENSE) && !control.matches(INLINE) ? 43.9 : 23.9;
    if (width < 23.9 || height < least) problems.push(name);
    if (isMobile && control.matches('select, textarea, input:not([type=checkbox], [type=file], [type=range])') && parseFloat(getComputedStyle(control).fontSize) < 16) problems.push(`文字が小さい：${name}`);
  }
  if (document.documentElement.scrollWidth > window.innerWidth) problems.push('画面が横にはみ出している');
  return problems;
}, mobile);

/** 本文の文字のうち、大きさが theme.css の段階（--font-*）にないもの。ブラウザの既定（見出しの 1.17em、code の 13.33px など）が残っていないかを見る */
const offScaleText = (page: Page) => page.evaluate(() => {
  const root = getComputedStyle(document.documentElement);
  const scale = new Set(['xs', 'sm', 'md', 'lg', 'xl', '2xl'].map((step) => root.getPropertyValue(`--font-${step}`).trim()));
  const found = new Set<string>();
  for (const element of document.querySelectorAll<HTMLElement>('body *:not(script, style, option)')) {
    const hasText = element.matches('select, textarea, input:not([type=checkbox], [type=file], [type=range])') || [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
    const size = getComputedStyle(element).fontSize;
    if (hasText && !scale.has(size)) found.add(`${element.tagName.toLowerCase()}.${element.className}：${size}`);
  }
  return [...found];
});

for (const [id, title] of TOOLS) {
  test(`${title}：押せる範囲と文字が、決めた大きさ`, async ({ page }) => {
    await page.goto(`./#/${id}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    const sample = sampleButton(page);
    if ((await sample.count()) > 0) await sample.first().click();
    await expect(page.locator('[data-calculation-state="pending"]')).toHaveCount(0);
    /** 畳んだ中の部品も確かめる */
    await page.locator('main details').evaluateAll((all) => all.forEach((details) => { (details as HTMLDetailsElement).open = true; }));
    await settleRendering(page);
    expect(await smallControls(page, false), 'PC の幅').toEqual([]);
    expect(await offScaleText(page), '文字の大きさの段階').toEqual([]);
    await page.setViewportSize({ width: 390, height: 844 });
    await settleRendering(page);
    expect(await smallControls(page, true), 'スマートフォンの幅').toEqual([]);
  });
}

test('「サンプル」「クリア」は、操作の列でも欄の見出しの中でも同じ太さで、右端にそろう', async ({ page }) => {
  await page.goto('./#/diff');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('テキスト差分');
  await settleRendering(page);
  const sample = page.getByRole('button', { name: 'サンプル', exact: true });
  const clears = page.getByRole('button', { name: 'クリア', exact: true });
  await expect(clears).toHaveCount(2);
  const look = (button: Locator) => button.evaluate((el) => {
    const { fontWeight, fontSize, borderRadius } = getComputedStyle(el);
    return { fontWeight, fontSize, borderRadius };
  });
  expect(await look(clears.first())).toEqual(await look(sample));
  const right = (target: Locator) => target.evaluate((el) => Math.round(el.getBoundingClientRect().right));
  const edge = await right(page.getByRole('textbox', { name: '変更後', exact: true }));
  expect(await right(sample)).toBe(edge);
  expect(await right(clears.last())).toBe(edge);
});

test('キーボードで選んだ部品の枠は、部品の種類によらず同じ色と太さ', async ({ page }) => {
  await page.goto('./#/json');
  /** Tab で移ったときと同じ表示にするため、最後の操作をキーボードにしておく */
  await page.keyboard.press('Tab');
  const accent = await page.locator('.brand-mark').evaluate((el) => getComputedStyle(el).backgroundColor);
  const targets = {
    ボタン: page.getByRole('button', { name: 'サンプル', exact: true }),
    選択欄: page.getByRole('combobox', { name: 'インデント' }),
    入力欄: page.getByRole('textbox', { name: '入力', exact: true }),
    チェックボックス: page.getByRole('checkbox', { name: 'キーをソート' }),
    選択していない切り替え: page.getByRole('button', { name: 'ツリー', exact: true }),
    お気に入り: page.getByRole('button', { name: 'お気に入り' }),
    サイドバーの項目: page.getByRole('navigation', { name: 'ツール一覧' }).getByRole('link', { name: 'CSV ⇔ JSON', exact: true }),
  };
  for (const [name, target] of Object.entries(targets)) {
    await target.focus();
    await expect(target, name).toHaveCSS('outline', `2px solid ${accent}`);
  }
  /** 切り替えボタンの枠は、はみ出しを切り取る入れ物の内側に出す。選択中は背景と同じ色にしない */
  await targets.選択していない切り替え.focus();
  await expect(targets.選択していない切り替え).toHaveCSS('outline-offset', '-2px');
  const active = page.getByRole('button', { name: 'テキスト', exact: true });
  await active.focus();
  expect(await active.evaluate((el) => getComputedStyle(el).outlineColor === getComputedStyle(el).backgroundColor)).toBe(false);
});
