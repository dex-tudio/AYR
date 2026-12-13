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

/** The day's spending as a stock fall: `−32,400`, no won unit; zero has no sign. */
export function tickerTotal(total: Money): string {
  return total === '0' ? '0' : `−${formatMoney(total).slice(0, -1)}`;
}

/** Spending as a whole percent of the budget; it keeps counting past 100. */
export function spendPercent(total: Money, budget: Money): number {
  const limit = BigInt(budget);
  return limit === 0n ? 100 : Number((BigInt(total) * 100n) / limit);
}

export function haltLine(total: Money, budget: Money): string {
  const over = BigInt(total) - BigInt(budget);
  return over > 0n ? `거래정지 · 기준보다 ${group(over)} 더 씀` : '거래정지 · 기준 도달';
}

/** Local `HH:mm` of a stored payment time; null when the payment was saved before times were kept. */
export function clock(time: string | null): string | null {
  if (time === null) return null;
  const date = new Date(time);
  if (Number.isNaN(date.getTime())) return null;
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** The breaking-news line for the last payment. Shop names are never stored, so only identity, time and amount. */
export function headline(identity: string | undefined, approvals: Money[], times: (string | null)[]): string {
  const last = approvals.length - 1;
  if (last < 0) return '오늘 거래 없음';
  const who = identity ? `${identity} A씨` : 'A씨';
  const at = clock(times[last] ?? null);
  return `속보 · ${who}${at ? ` ${at}` : ''} ${formatMoney(approvals[last])} 매도`;
}

export const maxBars = 12;
/**
 * One bar per payment, hanging down by the day's running total (carried total first), scaled so the budget
 * and the total both fit. Only the latest twelve are drawn; `hidden` counts the rest.
 */
export function tickerBars(carried: Money, approvals: Money[], times: (string | null)[], budget: Money) {
  let running = BigInt(carried);
  const all = approvals.map((amount, index) => {
    running += BigInt(amount);
    return { amount, time: clock(times[index] ?? null), running };
  });
  const scale = Number(running > BigInt(budget) ? running : BigInt(budget)) || 1;
  const shown = all.slice(-maxBars);
  return {
    bars: shown.map(({ amount, time, running }) => ({ amount, time, depth: Number(running) / scale })),
    hidden: all.length - shown.length,
    budgetLine: Number(budget) / scale,
  };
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
