/**
 * e2e S9.2 Bàn phím ở các trạng thái kết thúc của màn ôn tập (test-cases.md: TC-S9.2-AC2-17). Mỗi
 * trạng thái dựng lại hai lần: một lần bấm bằng Enter, một lần bằng Space. Chặn service worker, lộ
 * trình mẫu S9.1 qua `page.route`; "lỗi đọc thẻ" bằng `breakReviewReads`.
 */
import { expect, test, type Page } from '@playwright/test';

import { expectHomeScreen } from '../E8/home.helpers';

import { tabToWithRing } from './review-a11y.helpers';
import {
  newCard,
  seedReviewProgress,
  serveReviewCardsPath,
} from './review-cards.helpers';
import {
  backHomeLink,
  DAY_MS,
  expectQuestion,
  finishedText,
  LOAD_ERROR_TEXT,
  NO_CARDS_TEXT,
  rate,
  REVIEW_NOW,
  REVIEW_SESSION_PATH,
} from './review-session-flow.helpers';
import {
  breakReviewReads,
  restoreReviewReads,
  reviewedCardDueAt,
} from './review-session.helpers';

const NONE_DUE_TEXT = 'Không có thẻ nào cần ôn lúc này.';
const KEYS = ['Enter', 'Space'] as const;

const retryButton = (page: Page) =>
  page.getByRole('button', { name: 'Thử lại', exact: true });

/** "Đã ôn xong 1 thẻ.": nạp lại một thẻ "mới" (ghi đè), chấm "Được". */
const openFinished = async (page: Page): Promise<void> => {
  await seedReviewProgress(page, { cards: [newCard('你好', 'meaning')] });
  await page.goto(REVIEW_SESSION_PATH);
  await expectQuestion(page, 1, 1);
  await rate(page, 'Được');
  await expect(finishedText(page, 1)).toBeVisible();
};

const openNoCards = async (page: Page): Promise<void> => {
  await seedReviewProgress(page);
  await page.goto(REVIEW_SESSION_PATH);
  await expect(page.getByText(NO_CARDS_TEXT, { exact: true })).toBeVisible();
};

/** Thẻ duy nhất còn 2 ngày nữa mới tới hạn (đồng hồ cố định ở `REVIEW_NOW`). */
const openNoneDue = async (page: Page): Promise<void> => {
  await page.clock.setFixedTime(REVIEW_NOW);
  await seedReviewProgress(page, {
    cards: [reviewedCardDueAt('你好', 'meaning', REVIEW_NOW + 2 * DAY_MS)],
  });
  await page.goto(REVIEW_SESSION_PATH);
  await expect(page.getByText(NONE_DUE_TEXT, { exact: true })).toBeVisible();
};

/** "Không tải được thẻ ôn tập." với một thẻ "mới" đã lưu. */
const openLoadError = async (page: Page): Promise<void> => {
  await seedReviewProgress(page, { cards: [newCard('你好', 'meaning')] });
  await breakReviewReads(page);
  await page.goto(REVIEW_SESSION_PATH);
  await expect(page.getByText(LOAD_ERROR_TEXT, { exact: true })).toBeVisible();
};

const END_STATES = [
  { label: '"Đã ôn xong 1 thẻ."', open: openFinished },
  { label: '"Bạn chưa có thẻ ôn tập…"', open: openNoCards },
  { label: `"${NONE_DUE_TEXT}"`, open: openNoneDue },
  { label: `"${LOAD_ERROR_TEXT}"`, open: openLoadError },
] as const;

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await serveReviewCardsPath(page);
});

test.describe('S9.2-AC2 Ôn một thẻ chỉ bằng bàn phím — trạng thái kết thúc', () => {
  END_STATES.forEach(({ label, open }) => {
    KEYS.forEach((key) => {
      test(`TC-S9.2-AC2-17: S9.2-AC2 Ôn một thẻ chỉ bằng bàn phím — ở ${label}, Tab tới "Về Trang chủ" có viền focus, ${key} về Trang chủ`, async ({
        page,
      }) => {
        await open(page);
        await tabToWithRing(page, backHomeLink(page));

        await page.keyboard.press(key);

        await expectHomeScreen(page);
      });
    });
  });

  test(`TC-S9.2-AC2-17: S9.2-AC2 Ôn một thẻ chỉ bằng bàn phím — ở "${LOAD_ERROR_TEXT}", Tab tới "Thử lại" có viền focus, Enter và Space đọc lại thẻ`, async ({
    page,
  }) => {
    for (const key of KEYS) {
      await openLoadError(page);
      await tabToWithRing(page, retryButton(page));
      await restoreReviewReads(page);

      await page.keyboard.press(key);

      await expectQuestion(page, 1, 1);
    }
  });
});
