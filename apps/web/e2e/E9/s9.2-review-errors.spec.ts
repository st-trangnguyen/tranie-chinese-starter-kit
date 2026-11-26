/**
 * e2e S9.2 Màn ôn tập khi không có thẻ để hỏi và khi không tải được thẻ (test-cases.md:
 * TC-S9.2-AC1-29, 30, 31, 34, 35, 36, 37, 38, 39). Chặn service worker, lộ trình mẫu S9.1 qua
 * `page.route`. "Lỗi đọc thẻ" = `breakReviewReads`; "đồng hồ cố định" = `page.clock.setFixedTime`.
 * Case "Tiếp …" chạy lại phần đầu trong cùng test để độc lập. Lưu lỗi (AC2-21…23):
 * `s9.2-review-errors-save.spec.ts`.
 */
import { expect, test, type Locator, type Page } from '@playwright/test';

import { completeOnboarding as completeIntroOnboarding } from '../E7/intro-lessons.helpers';
import { completeOnboarding, expectHomeScreen } from '../E8/home.helpers';
import {
  readFocusLostCount,
  recordFocusLoss,
} from '../E8/offline-audio-a11y.helpers';

import { expectFocusRing, expectNotInTabOrder } from './review-a11y.helpers';
import {
  readAlertInsertions,
  recordAlertInsertions,
} from './review-alerts.helpers';
import { finishReviewLesson } from './review-cards-lesson.helpers';
import {
  seedReviewProgress,
  serveReviewCardsPath,
} from './review-cards.helpers';
import {
  backHomeLink,
  DAY_MS,
  expectQuestion,
  faceHanzi,
  leaveToHome,
  LOAD_ERROR_TEXT,
  NO_CARDS_TEXT,
  openReviewFromHome,
  RATING_NAMES,
  ratingButton,
  REVIEW_NOW,
  REVIEW_SESSION_PATH,
  reviewAll,
  showAnswerButton,
  tabUntilFocused,
} from './review-session-flow.helpers';
import {
  breakReviewReads,
  restoreReviewReads,
  reviewedCardDueAt,
} from './review-session.helpers';

const NONE_DUE_TEXT = 'Không có thẻ nào cần ôn lúc này.';

const retryButton = (page: Page): Locator =>
  page.getByRole('button', { name: 'Thử lại', exact: true });

const anyCounter = (page: Page): Locator => page.getByText(/^Thẻ \d+ \/ \d+$/);

const reviewFace = (page: Page): Locator => page.locator('.review-face');

/** Không có "Thẻ x / y", "Hiện đáp án" hay nút chấm. */
const expectNoQuestion = async (page: Page): Promise<void> => {
  await expect(anyCounter(page)).toHaveCount(0);
  await expect(showAnswerButton(page)).toHaveCount(0);
  for (const name of RATING_NAMES) {
    await expect(ratingButton(page, name)).toHaveCount(0);
  }
};

/** Màn "Không tải được thẻ ôn tập.": thông báo đọc tự động (`alert`), "Thử lại", "Về Trang chủ". */
const expectLoadError = async (page: Page): Promise<void> => {
  await expect(page.getByRole('alert')).toHaveText(LOAD_ERROR_TEXT);
  await expect(page.getByRole('alert')).toHaveCount(1);
  await expect(retryButton(page)).toBeVisible();
  await expect(backHomeLink(page)).toBeVisible();
  await expectNoQuestion(page);
};

/**
 * TC-S9.2-AC1-34: đồng hồ cố định, `"谢谢" nghĩa` tới hạn từ 3 ngày trước, `"你好" nghĩa` tới hạn từ
 * hôm qua; lỗi đọc thẻ; mở màn ôn tập.
 */
const openTwoDueWithReadError = async (page: Page): Promise<void> => {
  await page.clock.setFixedTime(REVIEW_NOW);
  await seedReviewProgress(page, {
    cards: [
      reviewedCardDueAt('谢谢', 'meaning', REVIEW_NOW - 3 * DAY_MS),
      reviewedCardDueAt('你好', 'meaning', REVIEW_NOW - DAY_MS),
    ],
  });
  await breakReviewReads(page);
  await page.goto(REVIEW_SESSION_PATH);
  await expectLoadError(page);
};

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await serveReviewCardsPath(page);
});

test.describe('S9.2-AC1 Màn ôn tập khi không có thẻ để hỏi', () => {
  test('TC-S9.2-AC1-29: S9.2-AC1 Chưa có thẻ nào — bấm "Ôn tập" thì hiện "Bạn chưa có thẻ ôn tập…" và "Về Trang chủ", không có thẻ hay nút chấm', async ({
    page,
  }) => {
    await completeOnboarding(page, 15);
    await page.goto('/');
    await expectHomeScreen(page);

    await openReviewFromHome(page);

    await expect(page.getByText(NO_CARDS_TEXT, { exact: true })).toBeVisible();
    await expect(backHomeLink(page)).toBeVisible();
    await expectNoQuestion(page);

    await leaveToHome(page);
    await expectHomeScreen(page);
  });

  test('TC-S9.2-AC1-30: S9.2-AC1 Không có thẻ đến hạn — "你好" còn 1 ngày, "人" còn 2 ngày thì hiện "Không có thẻ nào cần ôn lúc này."', async ({
    page,
  }) => {
    await page.clock.setFixedTime(REVIEW_NOW);
    await seedReviewProgress(page, {
      cards: [
        reviewedCardDueAt('你好', 'meaning', REVIEW_NOW + DAY_MS),
        reviewedCardDueAt('人', 'meaning', REVIEW_NOW + 2 * DAY_MS),
      ],
    });

    await page.goto(REVIEW_SESSION_PATH);

    await expect(page.getByText(NONE_DUE_TEXT, { exact: true })).toBeVisible();
    await expect(backHomeLink(page)).toBeVisible();
    await expect(anyCounter(page)).toHaveCount(0);
  });

  test('TC-S9.2-AC1-31: S9.2-AC1 Không có thẻ đến hạn — xong bài H, chấm "Dễ" cả hai thẻ, mở lại thì "Không có thẻ nào cần ôn lúc này."', async ({
    page,
  }) => {
    await completeIntroOnboarding(page);
    await finishReviewLesson(page, 'h');
    await page.goto('/');
    await expectHomeScreen(page);
    await openReviewFromHome(page);
    await reviewAll(page, 2, 'Dễ');

    await leaveToHome(page);
    await openReviewFromHome(page);

    await expect(page.getByText(NONE_DUE_TEXT, { exact: true })).toBeVisible();
    await expect(page.getByText(NO_CARDS_TEXT)).toHaveCount(0);
  });
});

test.describe('S9.2-AC1 Không tải được thẻ thì thử lại được', () => {
  test('TC-S9.2-AC1-34: S9.2-AC1 Không tải được thẻ — hiện "Không tải được thẻ ôn tập." đọc tự động, "Thử lại", "Về Trang chủ", không có "Thẻ x / y"', async ({
    page,
  }) => {
    await openTwoDueWithReadError(page);
  });

  test('TC-S9.2-AC1-35: S9.2-AC1 Không tải được thẻ — bỏ lỗi, bấm "Thử lại" thì hiện "Thẻ 1 / 2" với "谢谢"', async ({
    page,
  }) => {
    await openTwoDueWithReadError(page);
    await restoreReviewReads(page);

    await retryButton(page).click();

    await expectQuestion(page, 1, 2);
    await expect(faceHanzi(page)).toHaveText('谢谢');
  });

  test('TC-S9.2-AC1-36: S9.2-AC1 Không tải được thẻ — giữ lỗi, "Thử lại" vẫn báo lỗi với hai nút; "Về Trang chủ" vào Trang chủ', async ({
    page,
  }) => {
    await openTwoDueWithReadError(page);
    await recordAlertInsertions(page);

    await retryButton(page).click();

    await expect
      .poll(() => readAlertInsertions(page))
      .toEqual([LOAD_ERROR_TEXT]);
    await expectLoadError(page);

    await leaveToHome(page);
    await expectHomeScreen(page);
  });
});

test.describe('S9.2-AC1 Focus sau khi Thử lại', () => {
  test('TC-S9.2-AC1-37: S9.2-AC1 Focus sau khi Thử lại — bàn phím: bỏ lỗi, Enter ở "Thử lại" thì focus mặt hỏi "Thẻ 1 / 2 谢谢", có viền, không trong thứ tự Tab', async ({
    page,
  }) => {
    await openTwoDueWithReadError(page);
    await restoreReviewReads(page);

    expect(await tabUntilFocused(page, retryButton(page))).toBe(true);
    await page.keyboard.press('Enter');

    await expectQuestion(page, 1, 2);
    await expect(faceHanzi(page)).toHaveText('谢谢');
    const questionFace = reviewFace(page);
    await expectFocusRing(questionFace);
    await expect(questionFace).toHaveAccessibleName(/^Thẻ 1 \/ 2/);
    await expectNotInTabOrder(page, questionFace);
  });

  test('TC-S9.2-AC1-38: S9.2-AC1 Focus sau khi Thử lại — bàn phím: giữ lỗi, Enter ở "Thử lại" thì focus vẫn ở "Thử lại", thông báo lỗi đọc lại', async ({
    page,
  }) => {
    await openTwoDueWithReadError(page);
    expect(await tabUntilFocused(page, retryButton(page))).toBe(true);
    await recordAlertInsertions(page);
    await recordFocusLoss(page);

    await page.keyboard.press('Enter');

    await expect
      .poll(() => readAlertInsertions(page))
      .toEqual([LOAD_ERROR_TEXT]);
    await expectLoadError(page);
    await expect(retryButton(page)).toBeFocused();
    expect(await readFocusLostCount(page)).toBe(0);
  });

  test('TC-S9.2-AC1-39: S9.2-AC1 Focus sau khi Thử lại — bỏ lỗi, Enter ở "Thử lại" mà không thẻ nào đến hạn thì focus ở "Không có thẻ nào cần ôn lúc này."', async ({
    page,
  }) => {
    await page.clock.setFixedTime(REVIEW_NOW);
    await seedReviewProgress(page, {
      cards: [reviewedCardDueAt('你好', 'meaning', REVIEW_NOW + DAY_MS)],
    });
    await breakReviewReads(page);
    await page.goto(REVIEW_SESSION_PATH);
    await expectLoadError(page);
    await restoreReviewReads(page);

    expect(await tabUntilFocused(page, retryButton(page))).toBe(true);
    await page.keyboard.press('Enter');

    const message = page.getByText(NONE_DUE_TEXT, { exact: true });
    await expect(message).toBeVisible();
    await expect(backHomeLink(page)).toBeVisible();
    await expect(message).toBeFocused();
    await expect(message).toHaveAccessibleName(NONE_DUE_TEXT);
  });
});
