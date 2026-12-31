/**
 * 処理にかかる時間（ミリ秒）を最大3回計り、最も短い値を返す。
 *
 * @remarks
 * 経過時間は、並行して動くほかのテストや PC の負荷で一時的に数倍に延びる。1回の値で判定すると、計算量が変わっていなくても失敗するため、
 * 負荷の影響が最も小さい回で判定する（計算量が増えていれば、どの回も遅くなる）。
 * 最大3回動かすため、合計が vitest の既定の時間切れ（5秒）を超えうるテストには、個別の時間切れを付ける。
 *
 * @param run - 計る処理。中で結果を確かめてもよい（失敗はそのまま伝わる）。
 * @param enough - これより短い回があれば、残りを計らずに終える（ミリ秒）。上限の判定では、上限と同じ値を渡す。
 */
export function fastestMs(run: () => void, enough = 0): number {
  let best = Infinity;
  for (let i = 0; i < 3 && best >= enough; i++) {
    const started = performance.now();
    run();
    best = Math.min(best, performance.now() - started);
  }
  return best;
}
