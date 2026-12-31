import { ErrorBox } from './ErrorMessage';

/**
 * ファイルの読み込み中・失敗の表示。文言は useFileLoader（src/hooks/useFileLoader.ts）の `loading` と `error` をそのまま渡す。
 *
 * @remarks
 * 失敗はファイルを選ぶ操作ごとに1回だけ出るため、入力が止まるのを待たずに読み上げる（role="alert"）。
 *
 * @param loading - 読み込み中か。
 * @param error - 失敗の文言。空文字なら出さない。
 */
export function FileLoadStatus({ loading = false, error }: { loading?: boolean; error: string }) {
  return (
    <>
      {loading && <p className="hint" role="status">ファイルを読み込み中…</p>}
      {error && <ErrorBox alert message={error} />}
    </>
  );
}
