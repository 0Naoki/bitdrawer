import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';

/** テスト専用の一時ディレクトリだけを作り、絶対パスを確認してから片付ける。 */
export function temporaryDirectory(t) {
  const root = mkdtempSync(join(tmpdir(), 'app-scripts-'));
  t.after(() => {
    const target = realpathSync(root);
    assert.equal(dirname(target), realpathSync(tmpdir()));
    assert.ok(basename(target).startsWith('app-scripts-'));
    rmSync(target, { recursive: true });
  });
  const write = (path, source) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), source);
  };
  return { root, write };
}
