export type HeadcountValidationResult = {
  ok: boolean;
  required: number;
  actual: number;
};

/**
 * 校驗「人頭/性別」是否符合購物車中需計入人頭的服務數量。
 * - required：所有需要人頭的項目 qty 總和（預設 service 皆需人頭；或 isHeadcount=true）
 * - actual：購物車內各項 paxM+paxF 的總和
 */
export function validateHeadcount(cart: Array<any>): HeadcountValidationResult {
  const required = (cart || [])
    .filter((i) => i?.isHeadcount || i?.type === 'service')
    .reduce((s, i) => s + (Number(i?.qty) || 0), 0);

  const actual = (cart || []).reduce(
    (s, i) => s + (Number(i?.paxM) || 0) + (Number(i?.paxF) || 0),
    0
  );

  return { ok: required === actual, required, actual };
}

