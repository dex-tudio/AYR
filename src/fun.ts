import { formatMoney, type Band, type Money } from './ledger/contracts.ts';

export type AmountUnit = 'won' | 'gukbap' | 'samgak' | 'alba';
export const amountUnits: AmountUnit[] = ['won', 'gukbap', 'samgak', 'alba'];
export function nextUnit(unit: AmountUnit): AmountUnit {
  return amountUnits[(amountUnits.indexOf(unit) + 1) % amountUnits.length];
}

// Thousands grouping through formatMoney, so the rule lives in one place.
const group = (value: bigint) => formatMoney(value.toString()).slice(0, -1);

export function convertAmount(total: Money, unit: AmountUnit): { text: string; caption: string } {
  formatMoney(total); // rejects invalid money before any BigInt parsing
  const amount = BigInt(total);
  switch (unit) {
    case 'won':
      return { text: formatMoney(total), caption: '오늘 쓴 돈' };
    case 'gukbap': {
      const tenths = (amount * 10n) / 10000n;
      return { text: `국밥 ${group(tenths / 10n)}.${tenths % 10n}그릇`, caption: '국밥 환산 · 1그릇 10,000원 기준' };
    }
    case 'samgak':
      return { text: `삼김 ${group(amount / 1500n)}개`, caption: '삼각김밥 환산 · 1개 1,500원 기준' };
    case 'alba': {
      const minutes = (amount * 60n) / 10320n;
      return { text: `알바 ${group(minutes / 60n)}시간 ${minutes % 60n}분`, caption: '알바 환산 · 시급 10,320원 기준' };
    }
  }
}

export function amountLabel(total: Money, unit: AmountUnit): string {
  const { text } = convertAmount(total, unit);
  return unit === 'won' ? `오늘 쓴 돈 ${formatMoney(total)}` : `오늘 쓴 돈 ${formatMoney(total)}, ${text}`;
}

export type RankTitles = Record<Band, string>;
/** Today's title for the identity's titles and the current band; null for an identity the app does not know. */
export function rankTitle(titles: RankTitles | undefined, band: Band): string | null {
  return titles ? titles[band] : null;
}

// Ties go to the heavier band: exceeded, then caution, then calm.
const tiePriority: Band[] = ['exceeded', 'caution', 'calm'];

/** The month's title: the identity's title for the band with the most days. */
export function monthBadge(counts: { band: Band; days: number }[], titles: RankTitles | undefined): string | null {
  if (!titles) return null;
  const totals: Record<Band, number> = { calm: 0, caution: 0, exceeded: 0 };
  for (const { band, days } of counts) totals[band] += days;
  if (tiePriority.reduce((sum, band) => sum + totals[band], 0) === 0) return '칭호 대기 중';
  let top = tiePriority[0];
  for (const band of tiePriority) if (totals[band] > totals[top]) top = band;
  return titles[top];
}
