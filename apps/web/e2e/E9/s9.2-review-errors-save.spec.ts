/**
 * e2e S9.2 Lưu mức chấm lỗi thì ở lại thẻ (test-cases.md: TC-S9.2-AC2-21, 22, 23). Chặn service
 * worker, lộ trình mẫu S9.1 qua `page.route`. "Lỗi lưu" = `breakReviewWrites(page, BREAK_CARD_WRITES)`.
 * "Được đọc tự động (lại)" = một phần tử `role="alert"` mới có đúng chữ thông báo được chèn vào trang.
 * Case "Tiếp …"/"Như …" chạy lại phần đầu trong cùng test để độc lập.
 */
import { expect, test, type Page } from '@playwright/test';

import { expectFocusRing, tabToWithRing } from './review-a11y.helpers';
import {
  readAlertInsertions,
  recordAlertInsertions,
} from './review-alerts.helpers';
import {
  BREAK_CARD_WRITES,
  breakReviewWrites,
  newCard,
  restoreReviewWrites,
  seedReviewProgress,
  serveReviewCardsPath,
  type ReviewCardRow,
} from './review-cards.helpers';
import {
  counter,
  expectQuestion,
  faceHanzi,
  RATING_NAMES,
  ratingButton,
  readCard,
  REVIEW_SESSION_PATH,
  showAnswerButton,
} from './review-session-flow.helpers';

const SAVE_ERROR_TEXT = 'Không lưu được kết quả. Hãy chấm lại.';

/** Vẫn ở "Thẻ 1 / 2" thẻ "你好", có thông báo lưu lỗi và 4 nút chấm bấm được. */
const expectStillOnFirstCard = async (page: Page): Promise<void> => {
  await expect(page.getByRole('alert')).toHaveText(SAVE_ERROR_TEXT);
  await expect(page.getByRole('alert')).toHaveCount(1);
  await expect(counter(page, 'Thẻ 1 / 2')).toBeVisible();
  await expect(faceHanzi(page)).toHaveText('你好');
  for (const name of RATING_NAMES) {
    await expect(ratingButton(page, name)).toBeEnabled();
  }
};

/** `"你好" nghĩa` đã lưu vẫn đúng như trước khi chấm: "mới", thời điểm ôn tiếp theo không đổi. */
const expectFirstCardUnchanged = async (
  page: Page,
  before: ReviewCardRow,
): Promise<void> => {
  const after = await readCard(page, '你好', 'meaning');
  expect(after.state).toBe('new');
  expect(after.due).toBe(before.due);
};

/**
 * TC-S9.2-AC2-21: hai thẻ "mới" "你好", "谢谢"; mở màn ôn tập; lỗi lưu; chỉ bàn phím: hiện đáp án,
 * Tab tới "Được", Enter. Trả về `"你好" nghĩa` đã lưu trước khi chấm.
 */
const rateGoodWithSaveError = async (page: Page): Promise<ReviewCardRow> => {
  await seedReviewProgress(page, {
    cards: [newCard('你好', 'meaning'), newCard('谢谢', 'meaning')],
  });
  await page.goto(REVIEW_SESSION_PATH);
  await expectQuestion(page, 1, 2);
  await expect(faceHanzi(page)).toHaveText('你好');
  const before = await readCard(page, '你好', 'meaning');
  await breakReviewWrites(page, BREAK_CARD_WRITES);
  await recordAlertInsertions(page);

  await tabToWithRing(page, showAnswerButton(page));
  await page.keyboard.press('Enter');
  await expect(ratingButton(page, 'Được')).toBeVisible();
  await tabToWithRing(page, ratingButton(page, 'Được'));
  await page.keyboard.press('Enter');

  await expect.poll(() => readAlertInsertions(page)).toEqual([SAVE_ERROR_TEXT]);
  return before;
};

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await serveReviewCardsPath(page);
});

test.describe('S9.2-AC2 Lưu lỗi thì ở lại thẻ', () => {
  test('TC-S9.2-AC2-21: S9.2-AC2 Lưu lỗi thì ở lại thẻ — bàn phím chấm "Được" lỗi lưu: vẫn "Thẻ 1 / 2" "你好", báo lỗi đọc tự động, focus ở "Được", thẻ không đổi', async ({
    page,
  }) => {
    const before = await rateGoodWithSaveError(page);

    await expectStillOnFirstCard(page);
    await expectFocusRing(ratingButton(page, 'Được'));
    await expectFirstCardUnchanged(page, before);
  });

  test('TC-S9.2-AC2-22: S9.2-AC2 Lưu lỗi thì ở lại thẻ — bỏ lỗi, bấm "Được" lần nữa thì sang "Thẻ 2 / 2" "谢谢", "你好" không còn "mới"', async ({
    page,
  }) => {
    await rateGoodWithSaveError(page);
    await expectStillOnFirstCard(page);
    await restoreReviewWrites(page);

    await ratingButton(page, 'Được').click();

    await expectQuestion(page, 2, 2);
    await expect(faceHanzi(page)).toHaveText('谢谢');
    await expect
      .poll(async () => (await readCard(page, '你好', 'meaning')).state)
      .not.toBe('new');
  });

  test('TC-S9.2-AC2-23: S9.2-AC2 Lưu lỗi thì ở lại thẻ — giữ lỗi, bấm "Khó" thì thông báo đọc lại, focus ở "Khó", "你好" vẫn "mới"', async ({
    page,
  }) => {
    const before = await rateGoodWithSaveError(page);
    await expectStillOnFirstCard(page);

    await ratingButton(page, 'Khó').click();

    await expect
      .poll(() => readAlertInsertions(page))
      .toEqual([SAVE_ERROR_TEXT, SAVE_ERROR_TEXT]);
    await expectStillOnFirstCard(page);
    await expect(ratingButton(page, 'Khó')).toBeFocused();
    await expectFirstCardUnchanged(page, before);
  });
});
