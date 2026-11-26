/**
 * e2e S9.2 Tự chấm, bấm nút chấm hai lần, hết thẻ của phiên (test-cases.md: TC-S9.2-AC2-5, 6, 7, 25,
 * 26). Chặn service worker, lộ trình mẫu S9.1 qua `page.route`. "Đồng hồ cố định" =
 * `page.clock.setFixedTime`.
 */
import { expect, test, type Page } from '@playwright/test';

import { HOME_URL } from '../E8/home.helpers';

import { closeMachines, openMachine } from './review-cards-backup.helpers';
import {
  newCard,
  seedReviewProgress,
  serveReviewCardsPath,
} from './review-cards.helpers';
import {
  backHomeLink,
  expectQuestion,
  faceHanzi,
  finishedText,
  MINUTE_MS,
  rate,
  RATING_NAMES,
  ratingButton,
  readCard,
  REVIEW_NOW,
  REVIEW_SESSION_PATH,
  reviewAll,
  showAnswerButton,
  tabUntilFocused,
} from './review-session-flow.helpers';

const THREE_NEW_CARDS = [
  newCard('你好', 'meaning'),
  newCard('谢谢', 'meaning'),
  newCard('人', 'meaning'),
];

/** Mặt hỏi "Thẻ 2 / 3" của "谢谢", chưa có đáp án; "谢谢" vẫn "mới". */
const expectStillOnSecondQuestion = async (page: Page): Promise<void> => {
  await expectQuestion(page, 2, 3);
  await expect(faceHanzi(page)).toHaveText('谢谢');
  await expect(ratingButton(page, 'Được')).toHaveCount(0);
  expect((await readCard(page, '谢谢', 'meaning')).state).toBe('new');
};

/** Đồng hồ cố định ở `REVIEW_NOW`, nạp sẵn 3 thẻ "mới", mở màn ôn tập ở mặt hỏi thẻ "你好". */
const openThreeCardSession = async (page: Page): Promise<void> => {
  await page.clock.setFixedTime(REVIEW_NOW);
  await seedReviewProgress(page, { cards: THREE_NEW_CARDS });
  await page.goto(REVIEW_SESSION_PATH);
  await expectQuestion(page, 1, 3);
  await expect(faceHanzi(page)).toHaveText('你好');
};

test.describe('S9.2-AC2 Tự chấm 4 mức', () => {
  test.use({ serviceWorkers: 'block' });

  test.beforeEach(async ({ page }) => {
    await serveReviewCardsPath(page);
  });

  test('TC-S9.2-AC2-5: S9.2-AC2 Chấm thì sang thẻ kế — chấm "Được" "你好" thì sang mặt hỏi "谢谢", thẻ "你好" có hạn mới khoảng 10 phút sau', async ({
    page,
  }) => {
    await page.clock.install({ time: REVIEW_NOW });
    await seedReviewProgress(page, {
      cards: [newCard('你好', 'meaning'), newCard('谢谢', 'meaning')],
    });
    await page.goto(REVIEW_SESSION_PATH);
    await expectQuestion(page, 1, 2);
    await expect(faceHanzi(page)).toHaveText('你好');

    await showAnswerButton(page).click();
    const ratedFrom = await page.evaluate(() => Date.now());
    await ratingButton(page, 'Được').click();

    await expectQuestion(page, 2, 2);
    await expect(faceHanzi(page)).toHaveText('谢谢');
    for (const name of RATING_NAMES) {
      await expect(ratingButton(page, name)).toHaveCount(0);
    }
    const rated = await readCard(page, '你好', 'meaning');
    expect(rated.state).not.toBe('new');
    expect(rated.due).toBeGreaterThan(ratedFrom);
    expect(rated.due - ratedFrom).toBeGreaterThanOrEqual(9 * MINUTE_MS);
    expect(rated.due - ratedFrom).toBeLessThanOrEqual(11 * MINUTE_MS);
  });

  test('TC-S9.2-AC2-25: S9.2-AC2 Hết thẻ của phiên — "Được" rồi "Khó" thì "Đã ôn xong 2 thẻ.", "Về Trang chủ" về Trang chủ', async ({
    page,
  }) => {
    await seedReviewProgress(page, {
      cards: [newCard('你好', 'meaning'), newCard('谢谢', 'meaning')],
    });
    await page.goto(REVIEW_SESSION_PATH);
    await expectQuestion(page, 1, 2);
    await rate(page, 'Được');
    await expectQuestion(page, 2, 2);
    await rate(page, 'Khó');

    await expect(finishedText(page, 2)).toBeVisible();
    await expect(backHomeLink(page)).toBeVisible();
    await expect(showAnswerButton(page)).toHaveCount(0);
    for (const name of RATING_NAMES) {
      await expect(ratingButton(page, name)).toHaveCount(0);
    }

    await backHomeLink(page).click();
    await expect(page).toHaveURL(HOME_URL);
  });

  test('TC-S9.2-AC2-26: S9.2-AC2 Hết thẻ của phiên — phiên một thẻ thì "Đã ôn xong 1 thẻ."', async ({
    page,
  }) => {
    await seedReviewProgress(page, { cards: [newCard('你好', 'meaning')] });
    await page.goto(REVIEW_SESSION_PATH);

    await reviewAll(page, 1);

    await expect(finishedText(page, 1)).toBeVisible();
  });
});

test.describe('S9.2-AC2 Bấm nút chấm hai lần', () => {
  test.afterEach(async () => {
    await closeMachines();
  });

  test('TC-S9.2-AC2-6: S9.2-AC2 Bấm nút chấm hai lần thật nhanh chỉ chấm một lần — nhấp đúp "Được" giống hệt bấm một lần', async ({
    browser,
  }) => {
    const page = await openMachine(browser);
    await openThreeCardSession(page);
    await showAnswerButton(page).click();
    await ratingButton(page, 'Được').dblclick();

    await expectStillOnSecondQuestion(page);
    const doubleRated = await readCard(page, '你好', 'meaning');

    const control = await openMachine(browser);
    await openThreeCardSession(control);
    await rate(control, 'Được');
    await expectQuestion(control, 2, 3);
    await expect
      .poll(async () => (await readCard(control, '你好', 'meaning')).state)
      .not.toBe('new');
    const singleRated = await readCard(control, '你好', 'meaning');

    expect(doubleRated).toEqual(singleRated);
  });

  test('TC-S9.2-AC2-7: S9.2-AC2 Bấm nút chấm hai lần thật nhanh chỉ chấm một lần — bàn phím: Enter hai lần ở "Được"', async ({
    browser,
  }) => {
    const page = await openMachine(browser);
    await openThreeCardSession(page);
    expect(await tabUntilFocused(page, showAnswerButton(page))).toBe(true);
    await page.keyboard.press('Enter');
    await expect(ratingButton(page, 'Được')).toBeVisible();
    expect(await tabUntilFocused(page, ratingButton(page, 'Được'))).toBe(true);

    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');

    await expectStillOnSecondQuestion(page);
    expect((await readCard(page, '你好', 'meaning')).state).not.toBe('new');
  });
});
