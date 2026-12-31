/**
 * 「サンプル」「クリア」のボタン。どのツールでも同じ順・同じ形で、操作の列の右端に置く。
 *
 * @remarks
 * ツールの上の操作の列（`.toolbar`）では最後の子にする。操作の列がないツールや、欄ごとに消すときは、
 * 入力欄の見出しの右（`Pane`・`LargeTextInput` の `actions`）に置く。
 *
 * @param onSample - 入力の例を入れる処理。省略すると「サンプル」を置かない。
 * @param sampleLabel - 「サンプル」のボタンの文言。入れる例の内容を区別するときだけ渡す。
 * @param onClear - 入力を消す処理。省略すると「クリア」を置かない。
 */
export function InputActions({ onSample, sampleLabel = 'サンプル', onClear }: {
  onSample?: () => void;
  sampleLabel?: string;
  onClear?: () => void;
}) {
  return (
    <span className="input-actions">
      {onSample && <button type="button" className="btn btn-ghost" onClick={onSample}>{sampleLabel}</button>}
      {onClear && <button type="button" className="btn btn-ghost" onClick={onClear}>クリア</button>}
    </span>
  );
}
