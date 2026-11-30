/**
 * e2e S9.2 Thoát và rời màn giữa phiên (test-cases.md: TC-S9.2-AC2-8, 9, 11–14). Chặn service
 * worker, lộ trình mẫu S9.1 qua `page.route` (trang mở lại cũng phải phục vụ lộ trình mẫu).
 */
import { expect, test, type Page } from '@playwright/test';

import { expectHomeScreen, HOME_URL } from '../E8/home.helpers';

import { expectCardRows } from './review-cards-backup.helpers';
import {
  newCard,
  seedReviewProgress,
  serveReviewCardsPath,
} from './review-cards.helpers';
import {
  backHomeLink,
  expectQuestion,
  faceHanzi,
  openReviewFromHome,
  rate,
  recordNativeDialogs,
  REVIEW_SESSION_PATH,
  REVIEW_SESSION_URL,
  reviewAll,
  showAnswerButton,
  tabUntilFocused,
} from './review-session-flow.helpers';

const TWO_NEW_CARDS = [newCard('你好', 'meaning'), newCard('谢谢', 'meaning')];
const THREE_NEW_CARDS = [...TWO_NEW_CARDS, newCard('人', 'meaning')];

/** Không có hộp thoại xác nhận nào: không hộp thoại gốc, không `role="dialog"`. */
const expectNoDialog = async (
  page: Page,
  nativeDialogs: readonly string[],
): Promise<void> => {
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  expect(nativeDialogs).toEqual([]);
};

/** Phiên mới chỉ có "谢谢" rồi "人" ("你好" đã chấm "Dễ" không còn). */
const expectSessionWithoutNihao = async (page: Page): Promise<void> => {
  await expectQuestion(page, 1, 2);
  await expect(faceHanzi(page)).toHaveText('谢谢');
  const reviewed = await reviewAll(page, 2);
  expect(reviewed.map((card) => card.prompt)).toEqual(['谢谢', '人']);
};

/** Nạp sẵn 3 thẻ "mới", mở màn ôn tập từ Trang chủ, chấm "Dễ" thẻ "你好". */
const rateFirstOfThreeEasy = async (page: Page): Promise<void> => {
  await seedReviewProgress(page, { cards: THREE_NEW_CARDS });
  await page.goto('/home');
  await openReviewFromHome(page);
  await expectQuestion(page, 1, 3);
  await expect(faceHanzi(page)).toHaveText('你好');
  await rate(page, 'Dễ');
  await expectQuestion(page, 2, 3);
};

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await serveReviewCardsPath(page);
});

test.describe('S9.2-AC2 Thoát giữa phiên giữ các thẻ đã chấm', () => {
  test('TC-S9.2-AC2-8: S9.2-AC2 Thoát giữa phiên giữ các thẻ đã chấm — "Về Trang chủ" rồi "Ôn tập" thì phiên chỉ có "谢谢", "人"', async ({
    page,
  }) => {
    await rateFirstOfThreeEasy(page);

    await backHomeLink(page).click();
    await expect(page).toHaveURL(HOME_URL);
    await openReviewFromHome(page);

    await expectSessionWithoutNihao(page);
  });

  test('TC-S9.2-AC2-9: S9.2-AC2 Thoát giữa phiên giữ các thẻ đã chấm — mở lại app thì phiên chỉ có "谢谢", "人"', async ({
    page,
    context,
  }) => {
    await rateFirstOfThreeEasy(page);

    await page.close();
    const reopened = await context.newPage();
    await serveReviewCardsPath(reopened);
    await reopened.goto('/');
    await expectHomeScreen(reopened);
    await openReviewFromHome(reopened);

    await expectSessionWithoutNihao(reopened);
  });
});

test.describe('S9.2-AC2 Rời màn giữa phiên bằng Về Trang chủ', () => {
  test('TC-S9.2-AC2-11: S9.2-AC2 Rời màn giữa phiên bằng Về Trang chủ — ở mặt hỏi, không hộp thoại, hai thẻ vẫn "mới"', async ({
    page,
  }) => {
    const nativeDialogs = recordNativeDialogs(page);
    await seedReviewProgress(page, { cards: TWO_NEW_CARDS });
    await page.goto(REVIEW_SESSION_PATH);
    await expectQuestion(page, 1, 2);

    await backHomeLink(page).click();

    await expectHomeScreen(page);
    await expectNoDialog(page, nativeDialogs);
    await expectCardRows(page, TWO_NEW_CARDS);

    await openReviewFromHome(page);
    await expectQuestion(page, 1, 2);
    await expect(faceHanzi(page)).toHaveText('你好');
  });

  test('TC-S9.2-AC2-12: S9.2-AC2 Rời màn giữa phiên bằng Về Trang chủ — ở mặt đáp án, không hộp thoại, hai thẻ vẫn "mới"', async ({
    page,
  }) => {
    const nativeDialogs = recordNativeDialogs(page);
    await seedReviewProgress(page, { cards: TWO_NEW_CARDS });
    await page.goto(REVIEW_SESSION_PATH);
    await expectQuestion(page, 1, 2);
    await showAnswerButton(page).click();
    await expect(page.getByRole('button', { name: 'Được' })).toBeVisible();
    await expect(backHomeLink(page)).toBeVisible();

    await backHomeLink(page).click();

    await expectHomeScreen(page);
    await expectNoDialog(page, nativeDialogs);
    await expectCardRows(page, TWO_NEW_CARDS);
  });

  test('TC-S9.2-AC2-13: S9.2-AC2 Rời màn giữa phiên bằng Về Trang chủ — nút quay lại của trình duyệt, không hộp thoại, mở lại "Thẻ 1 / 2"', async ({
    page,
  }) => {
    const nativeDialogs = recordNativeDialogs(page);
    await rateFirstOfThreeEasy(page);

    await page.goBack();

    await expect(page).not.toHaveURL(REVIEW_SESSION_URL);
    await expectHomeScreen(page);
    await expectNoDialog(page, nativeDialogs);

    await openReviewFromHome(page);
    await expectSessionWithoutNihao(page);
  });

  test('TC-S9.2-AC2-14: S9.2-AC2 Rời màn giữa phiên bằng Về Trang chủ — Tab tới "Về Trang chủ" có viền focus, Enter về Trang chủ', async ({
    page,
  }) => {
    const nativeDialogs = recordNativeDialogs(page);
    await seedReviewProgress(page, { cards: TWO_NEW_CARDS });
    await page.goto(REVIEW_SESSION_PATH);
    await expectQuestion(page, 1, 2);
    const link = backHomeLink(page);

    expect(await tabUntilFocused(page, link)).toBe(true);
    const outlineStyle = await link.evaluate(
      (element) => getComputedStyle(element).outlineStyle,
    );
    expect(outlineStyle).not.toBe('none');

    await page.keyboard.press('Enter');

    await expectHomeScreen(page);
    await expectNoDialog(page, nativeDialogs);
  });
});
