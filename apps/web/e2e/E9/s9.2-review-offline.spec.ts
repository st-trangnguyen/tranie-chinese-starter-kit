/**
 * e2e S9.2 Ôn và chấm khi offline (test-cases.md: TC-S9.2-AC2-27). Nội dung mẫu S9.1 nằm trong bản
 * build e2e, bật bằng cookie fixture trước lần mở trang đầu; service worker precache cùng code
 * (design D13). App mở một lần khi có mạng, service worker điều khiển trang, rồi mới
 * `context.setOffline(true)`.
 */
import { expect, test, type Page } from '@playwright/test';

import { openOnceWithServiceWorker } from '../E8/offline-audio.helpers';

import {
  newCard,
  seedReviewProgress,
  useReviewCardsFixture,
} from './review-cards.helpers';

const RATING_NAMES = ['Quên', 'Khó', 'Được', 'Dễ'] as const;

const reviewLink = (page: Page) =>
  page.getByRole('link', { name: 'Ôn tập', exact: true });

/** Từ Trang chủ (điều hướng trong app), bấm "Ôn tập" để mở màn ôn tập. */
const openReviewFromHome = async (page: Page): Promise<void> => {
  await expect(page).toHaveURL(/\/home$/);
  await reviewLink(page).click();
  await expect(page).toHaveURL(/\/review-session$/);
};

test.describe('S9.2 Ôn và chấm khi offline', () => {
  test('TC-S9.2-AC2-27: S9.2-AC2 Ôn và chấm khi offline — chấm "Dễ" "你好" nghĩa, mở lại vẫn offline thì không còn thẻ đến hạn', async ({
    page,
    context,
  }) => {
    await useReviewCardsFixture(context);
    await openOnceWithServiceWorker(page);
    await seedReviewProgress(page, { cards: [newCard('你好', 'meaning')] });
    await expect(reviewLink(page)).toBeVisible();

    await context.setOffline(true);
    await openReviewFromHome(page);

    await expect(page.getByText('Thẻ 1 / 1', { exact: true })).toBeVisible();
    await expect(page.getByText('你好', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Hiện đáp án' }).click();
    for (const name of RATING_NAMES) {
      await expect(
        page.getByRole('button', { name, exact: true }),
      ).toBeEnabled();
    }
    await page.getByRole('button', { name: 'Dễ', exact: true }).click();

    await expect(page.getByText('Đã ôn xong 1 thẻ.')).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);

    await page.close();
    const reopened = await context.newPage();
    await reopened.goto('/');
    await openReviewFromHome(reopened);

    await expect(
      reopened.getByText('Không có thẻ nào cần ôn lúc này.'),
    ).toBeVisible();
    await expect(reopened.getByText('你好', { exact: true })).toHaveCount(0);
    await expect(reopened.getByRole('alert')).toHaveCount(0);
  });
});
