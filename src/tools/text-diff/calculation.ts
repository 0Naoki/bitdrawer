import { diffText, type DiffOptions, type DiffResult } from './logic';
import { packRows, type PackedRows } from './packed';

/** 計算 Worker で差分を求めるときの要求。input が変更前、after が変更後 */
export type DiffRequest = DiffOptions & { input: string; after: string };

/** 画面用の差分。コピー用の全文は含めず、利用者が準備を選んだときだけ別のWorker要求で作る。 */
export type DiffCalculation = Omit<DiffResult, 'rows'> & { rows: PackedRows };

/** 表示に必要な差分だけを求める（計算 Worker から呼ぶ）。 */
export function calculateDiff(request: DiffRequest): DiffCalculation {
  const result = diffText(request.input, request.after, request);
  return { ...result, rows: packRows(result.rows, request.input, request.after) };
}
