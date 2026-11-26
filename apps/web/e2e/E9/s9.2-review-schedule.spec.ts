/**
 * e2e S9.2 Xếp lịch ôn theo FSRS (test-cases.md: TC-S9.2-AC3-3…8). Chặn service worker, lộ trình
 * mẫu S9.1 qua `page.route`. "Đồng hồ" = `page.clock.setFixedTime`; "tua đồng hồ tới X" = đặt lại
 * thời điểm cố định X. "Hai trình duyệt" = hai `openMachine` (hai `browser.newContext()`).
 */
import type { ReviewCard } from '@csk/shared';
import { expect, test, type Page } from '@playwright/test';

import {
  closeMachines,
  exportFromSettings,
  importAndOverwrite,
  openMachine,
  openNewLearnerSettings,
} from './review-cards-backup.helpers';
import {
  newCard,
  readReviewCards,
  seedReviewProgress,
  serveReviewCardsPath,
} from './review-cards.helpers';
import {
  expectQuestion,
  faceHanzi,
  finishedText,
  leaveToHome,
  MINUTE_MS,
  openReviewFromHome,
  rate,
  type RatingName,
  readCard,
  REVIEW_NOW,
  REVIEW_SESSION_PATH,
  reviewAll,
} from './review-session-flow.helpers';

const TWO_NEW_CARDS = [newCard('你好', 'meaning'), newCard('谢谢', 'meaning')];

/** Đồng hồ cố định ở `REVIEW_NOW`, nạp sẵn thẻ, mở Trang chủ. */
const seedAtReviewNow = async (
  page: Page,
  cards: readonly ReviewCard[],
): Promise<void> => {
  await page.clock.setFixedTime(REVIEW_NOW);
  await seedReviewProgress(page, { cards });
  await page.goto('/home');
};

/**
 * TC-S9.2-AC3-3: chấm "Dễ" thẻ "你好", "Về Trang chủ", "Ôn tập" lại ngay thì phiên chỉ có "谢谢".
 * Kết thúc ở màn ôn tập của phiên mới (chưa chấm "谢谢").
 */
const rateNihaoEasyThenReopen = async (page: Page): Promise<void> => {
  await seedAtReviewNow(page, TWO_NEW_CARDS);
  await openReviewFromHome(page);
  await expectQuestion(page, 1, 2);
  await expect(faceHanzi(page)).toHaveText('你好');
  await rate(page, 'Dễ');
  await expectQuestion(page, 2, 2);

  await leaveToHome(page);
  await openReviewFromHome(page);

  await expectQuestion(page, 1, 1);
  await expect(faceHanzi(page)).toHaveText('谢谢');
};

/** Ôn hết phiên `total` thẻ (chấm "Được"), trả về mặt hỏi của từng thẻ theo thứ tự. */
const sessionPrompts = async (page: Page, total: number): Promise<string[]> =>
  (await reviewAll(page, total)).map((card) => card.prompt);

test.use({ serviceWorkers: 'block' });

test.afterEach(async () => {
  await closeMachines();
});

test.describe('S9.2-AC3 Chấm Dễ thì thẻ chưa đến hạn lại ngay', () => {
  test.beforeEach(async ({ page }) => {
    await serveReviewCardsPath(page);
  });

  test('TC-S9.2-AC3-3: S9.2-AC3 Chấm Dễ thì thẻ chưa đến hạn lại ngay — "Ôn tập" lại ngay thì phiên "Thẻ 1 / 1" chỉ có "谢谢"', async ({
    page,
  }) => {
    await rateNihaoEasyThenReopen(page);

    expect(await sessionPrompts(page, 1)).toEqual(['谢谢']);
  });

  test('TC-S9.2-AC3-4: S9.2-AC3 Chấm Dễ thì thẻ chưa đến hạn lại ngay — tua tới đúng thời điểm ôn tiếp theo thì phiên có "你好"', async ({
    page,
  }) => {
    await rateNihaoEasyThenReopen(page);
    const { due } = await readCard(page, '你好', 'meaning');
    expect(due).toBeGreaterThan(REVIEW_NOW);

    await leaveToHome(page);
    await page.clock.setFixedTime(due);
    await openReviewFromHome(page);

    await expectQuestion(page, 1, 2);
    expect(await sessionPrompts(page, 2)).toContain('你好');
  });

  test('TC-S9.2-AC3-5: S9.2-AC3 Chấm Dễ thì thẻ chưa đến hạn lại ngay — tua tới 1 phút trước thời điểm ôn tiếp theo thì phiên không có "你好"', async ({
    page,
  }) => {
    await rateNihaoEasyThenReopen(page);
    const { due } = await readCard(page, '你好', 'meaning');
    expect(due - MINUTE_MS).toBeGreaterThan(REVIEW_NOW);

    await leaveToHome(page);
    await page.clock.setFixedTime(due - MINUTE_MS);
    await openReviewFromHome(page);

    await expectQuestion(page, 1, 1);
    expect(await sessionPrompts(page, 1)).toEqual(['谢谢']);
  });
});

test.describe('S9.2-AC3 Chấm Quên thì thẻ quay lại sớm hơn chấm Dễ', () => {
  test.beforeEach(async ({ page }) => {
    await serveReviewCardsPath(page);
  });

  /** TC-S9.2-AC3-6: trong một phiên chấm "Quên" "你好", "Dễ" "谢谢"; trả về hạn mới của "你好". */
  const rateForgetThenEasy = async (page: Page): Promise<number> => {
    await seedAtReviewNow(page, TWO_NEW_CARDS);
    await openReviewFromHome(page);
    await expectQuestion(page, 1, 2);
    await expect(faceHanzi(page)).toHaveText('你好');
    await rate(page, 'Quên');
    await expectQuestion(page, 2, 2);
    await expect(faceHanzi(page)).toHaveText('谢谢');
    await rate(page, 'Dễ');
    await expect(finishedText(page, 2)).toBeVisible();

    const nihao = await readCard(page, '你好', 'meaning');
    const xiexie = await readCard(page, '谢谢', 'meaning');
    expect(nihao.state).not.toBe('new');
    expect(xiexie.state).not.toBe('new');
    expect(nihao.due).toBeLessThan(xiexie.due);
    return nihao.due;
  };

  test('TC-S9.2-AC3-6: S9.2-AC3 Chấm Quên thì thẻ quay lại sớm hơn chấm Dễ — hạn mới của "你好" sớm hơn "谢谢", cả hai không còn "mới"', async ({
    page,
  }) => {
    await rateForgetThenEasy(page);
  });

  test('TC-S9.2-AC3-7: S9.2-AC3 Chấm Quên thì thẻ quay lại sớm hơn chấm Dễ — tua tới hạn của "你好" thì phiên "Thẻ 1 / 1" chỉ có "你好"', async ({
    page,
  }) => {
    const nihaoDue = await rateForgetThenEasy(page);

    await leaveToHome(page);
    await page.clock.setFixedTime(nihaoDue);
    await openReviewFromHome(page);

    await expectQuestion(page, 1, 1);
    expect(await sessionPrompts(page, 1)).toEqual(['你好']);
  });
});

/** Mở lại màn ôn tập, chờ "Thẻ 1 / 1" mặt hỏi "你好", chấm `name`. */
const rateOnlyNihao = async (page: Page, name: RatingName): Promise<void> => {
  await page.goto(REVIEW_SESSION_PATH);
  await expectQuestion(page, 1, 1);
  await expect(faceHanzi(page)).toHaveText('你好');
  await rate(page, name);
  await expect(finishedText(page, 1)).toBeVisible();
};

/** Tua đồng hồ tới thời điểm ôn tiếp theo của "你好" nghĩa (đọc từ phía test), trả về thời điểm đó. */
const advanceToNihaoDue = async (page: Page): Promise<number> => {
  const { due } = await readCard(page, '你好', 'meaning');
  await page.clock.setFixedTime(due);
  return due;
};

test.describe('S9.2-AC3 Thẻ nhập từ file sao lưu chấm ra cùng kết quả như máy gốc', () => {
  test('TC-S9.2-AC3-8: S9.2-AC3 Thẻ nhập từ file sao lưu chấm ra cùng kết quả như máy gốc — sau khi chấm "Khó", "你好" nghĩa ở B giống hệt ở A', async ({
    browser,
  }) => {
    const machineA = await openMachine(browser);
    await machineA.clock.setFixedTime(REVIEW_NOW);
    await seedReviewProgress(machineA, {
      cards: [newCard('你好', 'meaning')],
    });
    await rateOnlyNihao(machineA, 'Được');
    await advanceToNihaoDue(machineA);
    await rateOnlyNihao(machineA, 'Quên');
    await advanceToNihaoDue(machineA);
    await rateOnlyNihao(machineA, 'Được');
    const backupPath = await exportFromSettings(machineA);

    const machineB = await openNewLearnerSettings(browser);
    await importAndOverwrite(machineB, backupPath);
    expect(await readReviewCards(machineB)).toEqual(
      await readReviewCards(machineA),
    );

    const { due } = await readCard(machineA, '你好', 'meaning');
    const sharedTime = due + 60 * MINUTE_MS;
    await machineA.clock.setFixedTime(sharedTime);
    await machineB.clock.setFixedTime(sharedTime);
    await rateOnlyNihao(machineB, 'Khó');
    await rateOnlyNihao(machineA, 'Khó');

    const cardOnA = await readCard(machineA, '你好', 'meaning');
    const cardOnB = await readCard(machineB, '你好', 'meaning');
    expect(cardOnA.lastReview).toBe(sharedTime);
    expect(cardOnB).toEqual(cardOnA);
  });
});
