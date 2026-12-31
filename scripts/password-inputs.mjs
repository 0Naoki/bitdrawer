/**
 * 長さと異なる文字数を分け、重複除去の費用と大きな文字集合の費用を測る合成入力。
 * 記号の欄の上限（src/tools/password-generator/logic.ts の MAX_CONFIG_LENGTH。200,000単位）までにする。超えると生成されず、計測が終わらない
 */
export function passwordInputs() {
  return [
    ...[1000, 100_000, 200_000].map((codePoints) => ({ alphabet: 'repeated', codePoints, distinctSymbols: 1, symbols: 'x'.repeat(codePoints) })),
    ...[1000, 100_000].map((codePoints) => ({ alphabet: 'distinct', codePoints, distinctSymbols: codePoints,
      symbols: Array.from({ length: codePoints }, (_, i) => String.fromCodePoint(0x10000 + i)).join('') })),
  ];
}
