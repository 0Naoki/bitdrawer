import { useEffect, useState } from 'react';
import { clearAllData } from '../lib/storage';

/** 入力内容の保存についての説明と、保存データの全消去 */
export function PrivacySettings() {
  const [confirming, setConfirming] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);

  /** 確認状態は数秒で元に戻す */
  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 4000);
    return () => clearTimeout(t);
  }, [confirming]);

  const clear = () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    clearAllData();
  };

  return (
    <div className="privacy">
      {/**
        説明が長く、開いたままではツール一覧の表示を狭めるため、要点だけを出して畳む。
        details 要素は使わない。閉じた details がページにあると、Chrome で大きな入力（50万単位）の全文の編集が
        1〜2秒から8秒以上に延び、サイドバーは全ツールに出るため、開いたときだけ説明を描画する
      */}
      <button type="button" className="privacy-toggle" aria-expanded={detailOpen} onClick={() => setDetailOpen((open) => !open)}>
        <span aria-hidden="true">{detailOpen ? '▾' : '▸'}</span> 入力は外部に送信しません（詳細）
      </button>
      {detailOpen && <>
        <p className="privacy-note">
          入力内容はこのタブの中だけに保持し、外部には送信されません。タブを閉じると通常は消えますが、ブラウザのセッション復元で戻る場合があります。明示的に破棄するときは全消去を使ってください。
        </p>
        <p className="privacy-note">全消去では、オフラインで使うために保存したアプリのファイルも消去します。消去した後は、次に開くときにネットワークへの接続が必要です。</p>
      </>}
      <button type="button" className={confirming ? 'link-btn danger' : 'link-btn'} aria-describedby="clear-all-note" onClick={clear}>
        {confirming ? 'もう一度押すと消去します' : '保存データをすべて消去'}
      </button>
      {/** 取り消せない影響は、畳まずにいつも見せる */}
      <p id="clear-all-note" className="privacy-note">開いている別タブの入力と編集履歴も破棄します。</p>
    </div>
  );
}
