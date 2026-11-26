/**
 * e2e khói S9.2 (task 10.1, design D13): kiểm helper và file mẫu dùng cho các spec S9.2 chạy đúng
 * trên bản build. Lộ trình mẫu S9.1 qua `page.route`, chặn service worker.
 */
import { expect, test, type Page } from '@playwright/test';

import { completeOnboarding } from '../E7/intro-lessons.helpers';
import { openSettingsFromPath } from '../E8/settings.helpers';

import {
  closeMachines,
  importAndOverwrite,
  openMachine,
  reviewFixturePath,
} from './review-cards-backup.helpers';
import {
  newCard,
  seedReviewProgress,
  serveReviewCardsPath,
} from './review-cards.helpers';
import {
  breakReviewReads,
  ON_TAP_DEN_HAN_NOW,
  restoreReviewReads,
} from './review-session.helpers';

const REVIEW_SESSION_PATH = '/review-session';

const counter = (page: Page, text: string) =>
  page.getByText(text, { exact: true });

test.describe('S9.2 khói: helper và file mẫu', () => {
  test.use({ serviceWorkers: 'block' });

  test.afterEach(async () => {
    await closeMachines();
  });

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

  test('S9.2 khói: on-tap-den-han.json nhập được, đúng ngày đặt đồng hồ thì ôn "谢谢" rồi "你", không hỏi "人"', async ({
    browser,
  }) => {
    const page = await openMachine(browser);
    await page.clock.install({ time: ON_TAP_DEN_HAN_NOW });
    await completeOnboarding(page);
    await openSettingsFromPath(page);
    await importAndOverwrite(page, reviewFixturePath('on-tap-den-han.json'));

    await page.goto(REVIEW_SESSION_PATH);

    await expect(counter(page, 'Thẻ 1 / 2')).toBeVisible();
    await expect(page.getByText('谢谢', { exact: true })).toBeVisible();
    await expect(page.getByText('人', { exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Hiện đáp án' }).click();
    await page.getByRole('button', { name: 'Được', exact: true }).click();

    await expect(counter(page, 'Thẻ 2 / 2')).toBeVisible();
    await expect(page.getByText('你', { exact: true })).toBeVisible();
    await expect(page.getByText('人', { exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Hiện đáp án' }).click();
    await page.getByRole('button', { name: 'Được', exact: true }).click();

    await expect(page.getByText('Đã ôn xong 2 thẻ.')).toBeVisible();
    await expect(page.getByText('人', { exact: true })).toHaveCount(0);
  });
});
