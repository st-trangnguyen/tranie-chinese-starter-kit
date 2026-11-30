/**
 * e2e khói S9.2 (task 10.1, design D13): kiểm helper dùng cho các spec S9.2 chạy đúng trên bản
 * build. Lộ trình mẫu S9.1 qua `page.route`, chặn service worker. File mẫu `on-tap-den-han.json`
 * được kiểm ở `s9.2-review-session.spec.ts` (TC-S9.2-AC1-8-tự-động).
 */
import { expect, test, type Page } from '@playwright/test';

import {
  newCard,
  seedReviewProgress,
  serveReviewCardsPath,
} from './review-cards.helpers';
import { breakReviewReads, restoreReviewReads } from './review-session.helpers';

const REVIEW_SESSION_PATH = '/review-session';

const counter = (page: Page, text: string) =>
  page.getByText(text, { exact: true });

test.describe('S9.2 khói: helper', () => {
  test.use({ serviceWorkers: 'block' });

  test('S9.2 khói: thẻ nạp sẵn hiện trên màn ôn tập', async ({ page }) => {
    await serveReviewCardsPath(page);
    await seedReviewProgress(page, { cards: [newCard('你好', 'meaning')] });

    await page.goto(REVIEW_SESSION_PATH);

    await expect(counter(page, 'Thẻ 1 / 1')).toBeVisible();
    await expect(page.getByText('你好', { exact: true })).toBeVisible();
  });

  test('S9.2 khói: breakReviewReads làm màn báo lỗi tải, restoreReviewReads rồi Thử lại thì tải được', async ({
    page,
  }) => {
    await serveReviewCardsPath(page);
    await seedReviewProgress(page, { cards: [newCard('你好', 'meaning')] });
    await breakReviewReads(page);

    await page.goto(REVIEW_SESSION_PATH);

    await expect(page.getByText('Không tải được thẻ ôn tập.')).toBeVisible();
    await expect(counter(page, 'Thẻ 1 / 1')).toHaveCount(0);

    await restoreReviewReads(page);
    await page.getByRole('button', { name: 'Thử lại' }).click();
    await expect(counter(page, 'Thẻ 1 / 1')).toBeVisible();
  });
});
