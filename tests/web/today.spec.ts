import { test, expect } from '@playwright/test';

test('today shows fake amount, phrase and identity with no horizontal overflow', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('미리보기 · 가짜 기록')).toBeVisible();
  await expect(page.getByTestId('today-total')).toHaveText('−32,400');
  await expect(page.getByText('오늘 좀 쓰는데?')).toBeVisible();
  await expect(page.getByTestId('rank-title')).toHaveText('월급 도둑맞음');
  await expect(page.getByTestId('today-change')).toHaveText('▼ 64% · 기준 50,000');
  await expect(page.getByTestId('today-left')).toHaveText('17,600');
  await expect(page.getByTestId('today-halt')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('today shows only the reception status, not setup cards', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('reception-status')).toBeVisible();
  await expect(page.getByRole('link', { name: '결제 문자 연결하기' })).toHaveCount(0);
  await expect(page.getByText('문자가 오면, 알아서')).toHaveCount(0);
});
test('read error does not display a zero balance and can retry', async ({ page }) => {
  await page.goto('/?scenario=readFailure');
  await expect(page.getByRole('alert')).toContainText('기록을 불러오지 못했어요');
  await expect(page.getByTestId('today-total')).toHaveCount(0);
  await page.getByRole('button', { name: '다시 불러오기' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByTestId('ayr-preview-connected')).toHaveCount(0);
});
test('retry after a failed read reads again and recovers', async ({ page }) => {
  await page.goto('/?scenario=readFailureOnce');
  await expect(page.getByRole('alert')).toContainText('기록을 불러오지 못했어요');
  await expect(page.getByTestId('ayr-preview-connected')).toHaveCount(0);
  await page.getByRole('button', { name: '다시 불러오기' }).click();
  await expect(page.getByTestId('today-total')).toHaveText('−32,400');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByTestId('ayr-preview-connected')).toBeVisible();
});
test('first start is distinct from configured empty records', async ({ page }) => {
  await page.goto('/?scenario=firstStart');
  // A ledger that has not finished onboarding is sent to the onboarding flow instead of showing a zero.
  await expect(page.getByRole('heading', { name: '님 정체가 뭐임?' })).toBeVisible();
  // The native smoke relies on this marker for a fresh ledger that has not finished onboarding.
  await expect(page.getByTestId('ayr-preview-connected')).toBeVisible();
  await expect(page.getByTestId('today-total')).toHaveCount(0);
  await page.goto('/?scenario=empty');
  await expect(page.getByTestId('today-total')).toHaveText('0');
});
test('maximum money keeps every digit and the won unit visible', async ({ page }) => {
  await page.goto('/?scenario=maximum');
  const amount = page.getByTestId('today-total');
  await expect(amount).toHaveText('−25,200,470,046,051,300');
  expect(await amount.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  const box = await amount.boundingBox();
  const viewportWidth = page.viewportSize()!.width;
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewportWidth);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('tab labels sit fully inside their tab at every viewport', async ({ page }) => {
  await page.goto('/');
  for (const name of ['오늘', '월별', '설정']) {
    const tab = await page.getByRole('tab', { name }).boundingBox();
    const text = page.getByRole('tab', { name }).getByText(name, { exact: true });
    const label = await text.boundingBox();
    // An empty icon box once squeezed the label below its own font size and pushed it to the bottom of the bar.
    const fontSize = await text.evaluate(element => parseFloat(getComputedStyle(element).fontSize));
    expect(label!.height).toBeGreaterThanOrEqual(fontSize);
    expect(label!.y).toBeGreaterThanOrEqual(tab!.y);
    expect(label!.y + label!.height).toBeLessThanOrEqual(tab!.y + tab!.height);
  }
});
test('the news band names the last payment and the bars follow every payment', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('news-band')).toHaveText('속보 · 직장인 A씨 19:05 18,600원 매도');
  await expect(page.getByTestId('fall-bar')).toHaveCount(3);
  await expect(page.getByTestId('fall-chart')).toContainText('08:12');
  await page.getByRole('link', { name: '오늘 거래 3건' }).click();
  await expect(page).toHaveURL(/\/spending$/);
});
test('a day with no payment says so instead of drawing an empty chart', async ({ page }) => {
  await page.goto('/?scenario=empty');
  await expect(page.getByTestId('news-band')).toHaveText('오늘 거래 없음');
  await expect(page.getByTestId('fall-chart')).toHaveCount(0);
  await expect(page.getByTestId('today-change')).toHaveText('▼ 0% · 기준 50,000');
});
test('a payment saved before times were kept shows no time', async ({ page }) => {
  await page.goto('/?scenario=carried');
  await expect(page.getByTestId('news-band')).toHaveText('속보 · 직장인 A씨 3,000원 매도');
  await expect(page.getByTestId('fall-chart')).toContainText('시각 없음');
});
test('going over the budget halts trading with how much more was spent', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: '오늘 거래 3건' }).click();
  await page.getByRole('button', { name: '자백하기' }).click();
  await page.getByLabel('금액(원)').fill('30000');
  await page.getByRole('button', { name: '자백', exact: true }).click();
  await expect(page.getByTestId('spending-total')).toHaveText('62,400원');
  await page.getByRole('button', { name: '뒤로' }).click();
  await expect(page.getByTestId('news-band')).toHaveText(/30,000원 매도$/);
  await expect(page.getByTestId('today-halt')).toHaveText('거래정지 · 기준보다 12,400 더 씀');
  await expect(page.getByTestId('today-left')).toHaveCount(0);
  await expect(page.getByTestId('rank-title')).toHaveText('퇴사 불가 확정');
});
test('tapping the amount cycles the unit and keeps the exact won in its name', async ({ page }) => {
  await page.goto('/');
  const amount = page.getByRole('button', { name: /^오늘 쓴 돈 32,400원/ });
  await expect(amount).toBeVisible();
  await amount.click();
  await expect(page.getByTestId('today-total')).toHaveText(/^국밥 /);
  await expect(page.getByRole('button', { name: /^오늘 쓴 돈 32,400원, 국밥 / })).toBeVisible();
  await expect(page.getByTestId('today-change')).toHaveText('국밥 환산 · 1그릇 10,000원 기준');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /^오늘 쓴 돈 32,400원/ }).click();
  await expect(page.getByTestId('today-total')).toHaveText('−32,400');
});
