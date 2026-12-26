import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

const demoSwitch = (page: Page) => page.getByRole('switch', { name: '예시 기록으로 보기' });
const openSettings = async (page: Page) => {
  await page.getByRole('tab', { name: '설정' }).click();
  await expect(page.getByRole('heading', { name: '종목 정보', exact: true })).toBeVisible();
};

test('example records replace the screens, refuse edits and give the real record back when turned off', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('news-band')).toHaveText('속보 · 직장인 A씨 19:05 18,600원 매도');
  await openSettings(page);
  await expect(page.getByText('실제 기록은 그대로 두고 화면만 바꿔요.')).toBeVisible();
  await expect(demoSwitch(page)).not.toBeChecked();
  await demoSwitch(page).click();
  await expect(demoSwitch(page)).toBeChecked();
  await page.getByRole('tab', { name: '오늘' }).click();
  await expect(page.getByTestId('news-band')).toHaveText('속보 · 직장인 A씨 19:05 18,000원 매도');
  await expect(page.getByTestId('fall-bar')).toHaveCount(3);
  await expect(page.getByTestId('reception-status')).toContainText('오늘 쓴 돈에 반영했어요');
  // Editing the example is refused with a reason, and the list stays the example.
  await page.getByRole('link', { name: '오늘 거래 3건' }).click();
  await page.getByRole('button', { name: '1번째 지출 4,800원 없던 일로' }).click();
  await page.getByRole('button', { name: '4,800원 지우기' }).click();
  await expect(page.getByRole('alert')).toContainText('예시 기록을 보는 중이라 바꿀 수 없어요');
  await expect(page.getByText('체결 3건')).toBeVisible();
  await page.getByRole('button', { name: '뒤로' }).click();
  await openSettings(page);
  await demoSwitch(page).click();
  await expect(demoSwitch(page)).not.toBeChecked();
  await page.getByRole('tab', { name: '오늘' }).click();
  await expect(page.getByTestId('news-band')).toHaveText('속보 · 직장인 A씨 19:05 18,600원 매도');
});

test('redoing the setup while showing example records walks every step without saving', async ({ page }) => {
  await page.goto('/');
  await openSettings(page);
  await demoSwitch(page).click();
  await expect(demoSwitch(page)).toBeChecked();
  await page.getByRole('button', { name: '처음 설정 다시 하기' }).click();
  await expect(page.getByText('예시 기록을 보는 중이라 여기서 고른 건 저장되지 않아요.')).toBeVisible();
  await page.getByRole('button', { name: '다음' }).click();
  await expect(page.getByRole('heading', { name: '어떻게 결제하나요?', exact: true })).toBeVisible();
  await expect(page.getByText('저장하지 못했어요')).toHaveCount(0);
  for (let step = 2; step < 5; step++) await page.getByRole('button', { name: '다음' }).click();
  await page.getByRole('button', { name: '시작하기' }).click();
  await expect(page.getByTestId('news-band').filter({ visible: true })).toHaveText('속보 · 직장인 A씨 19:05 18,000원 매도');
});
