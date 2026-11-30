/**
 * e2e S9.2 Màn ôn tập: lấy thẻ đến hạn, danh sách chốt lúc mở màn, thẻ bị bỏ qua (test-cases.md:
 * TC-S9.2-AC1-7, 8 (bản tự động), 9, 14–19; design D13). Thứ tự hỏi:
 * `s9.2-review-session-order.spec.ts`; chấm: `s9.2-review-session-rating.spec.ts`; rời/thoát:
 * `s9.2-review-session-leave.spec.ts`. Chặn service worker, lộ trình mẫu S9.1 qua `page.route`.
 */
import { expect, test, type Page } from '@playwright/test';

import { completeOnboarding } from '../E7/intro-lessons.helpers';
import { HOME_URL, runClockUntil } from '../E8/home.helpers';
import { openSettingsFromPath } from '../E8/settings.helpers';

import { finishReviewLesson } from './review-cards-lesson.helpers';
import { UNKNOWN_WORD_ID } from './review-cards.content';
import {
  exportFromSettings,
  importAndOverwrite,
  readBackupReviewPart,
  reviewFixturePath,
} from './review-cards-backup.helpers';
import {
  newCard,
  readReviewCards,
  seedReviewProgress,
  serveReviewCardsPath,
} from './review-cards.helpers';
import {
  backHomeLink,
  counter,
  DAY_MS,
  expectQuestion,
  faceHanzi,
  finishedText,
  LOAD_ERROR_TEXT,
  NO_CARDS_TEXT,
  openReviewFromHome,
  rate,
  readCard,
  REVIEW_NOW,
  REVIEW_SESSION_PATH,
  reviewAll,
} from './review-session-flow.helpers';
import { reviewedCardDueAt, seedRawCardRow } from './review-session.helpers';

const hanziText = (page: Page, text: string) =>
  page.getByText(text, { exact: true });

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: REVIEW_NOW });
  await serveReviewCardsPath(page);
});

test.describe('S9.2-AC1 Lấy các thẻ đến hạn', () => {
  test('TC-S9.2-AC1-7: S9.2-AC1 Chỉ hỏi thẻ đến hạn, hạn sớm hơn hỏi trước — "谢谢" rồi "你好", không hỏi "人"', async ({
    page,
  }) => {
    await seedReviewProgress(page, {
      cards: [
        reviewedCardDueAt('你好', 'meaning', REVIEW_NOW - DAY_MS),
        reviewedCardDueAt('谢谢', 'meaning', REVIEW_NOW - 3 * DAY_MS),
        reviewedCardDueAt('人', 'meaning', REVIEW_NOW + 2 * DAY_MS),
      ],
    });

    await page.goto(REVIEW_SESSION_PATH);

    await expectQuestion(page, 1, 2);
    await expect(faceHanzi(page)).toHaveText('谢谢');
    await expect(hanziText(page, '人')).toHaveCount(0);
    await rate(page, 'Được');

    await expectQuestion(page, 2, 2);
    await expect(faceHanzi(page)).toHaveText('你好');
    await expect(hanziText(page, '人')).toHaveCount(0);
    await rate(page, 'Được');

    await expect(finishedText(page, 2)).toBeVisible();
    await expect(hanziText(page, '人')).toHaveCount(0);
  });

  test('TC-S9.2-AC1-8-tự-động: S9.2-AC1 Chỉ hỏi thẻ đến hạn — nhập on-tap-den-han.json ở ngày đặt đồng hồ thì ôn "谢谢" rồi "你", không hỏi "人"', async ({
    page,
  }) => {
    await completeOnboarding(page);
    await openSettingsFromPath(page);
    await importAndOverwrite(page, reviewFixturePath('on-tap-den-han.json'));

    await page.goto(REVIEW_SESSION_PATH);

    const reviewed = await reviewAll(page, 2);
    expect(reviewed.map((card) => card.prompt)).toEqual(['谢谢', '你']);
    await expect(hanziText(page, '人')).toHaveCount(0);
  });

  test('TC-S9.2-AC1-9: S9.2-AC1 Thẻ mới được hỏi ngay — xong bài mẫu H thì "你好" nghĩa rồi "你好" nghe', async ({
    page,
  }) => {
    await completeOnboarding(page);
    await finishReviewLesson(page, 'h');
    await page.getByRole('link', { name: 'Trang chủ' }).click();
    await openReviewFromHome(page);

    await expectQuestion(page, 1, 2);
    await expect(faceHanzi(page)).toHaveText('你好');
    await rate(page, 'Được');

    await expectQuestion(page, 2, 2);
    await expect(faceHanzi(page)).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Nghe', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Hiện đáp án' }).click();
    await expect(faceHanzi(page)).toHaveText('你好');
  });
});

/** TC-S9.2-AC1-14: phiên 2 thẻ "mới", "Quên" thẻ một, tua qua hạn mới của nó, chấm thẻ hai. */
const rateForgetThenPassItsDue = async (page: Page): Promise<void> => {
  await seedReviewProgress(page, {
    cards: [newCard('你好', 'meaning'), newCard('谢谢', 'meaning')],
  });
  await page.goto(REVIEW_SESSION_PATH);
  await expectQuestion(page, 1, 2);
  await expect(faceHanzi(page)).toHaveText('你好');
  await rate(page, 'Quên');
  await expectQuestion(page, 2, 2);

  await expect
    .poll(async () => (await readCard(page, '你好', 'meaning')).state)
    .not.toBe('new');
  const { due } = await readCard(page, '你好', 'meaning');
  await runClockUntil(page, new Date(due + 1_000));

  await expect(faceHanzi(page)).toHaveText('谢谢');
  await rate(page, 'Được');
  await expect(finishedText(page, 2)).toBeVisible();
};

test.describe('S9.2-AC1 Danh sách chốt lúc mở màn', () => {
  test('TC-S9.2-AC1-14: S9.2-AC1 Danh sách chốt lúc mở màn — thẻ "Quên" tới hạn lại giữa phiên không được hỏi lại', async ({
    page,
  }) => {
    await rateForgetThenPassItsDue(page);

    await expect(counter(page, 'Thẻ 3 / 3')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Hiện đáp án' })).toHaveCount(
      0,
    );
  });

  test('TC-S9.2-AC1-15: S9.2-AC1 Danh sách chốt lúc mở màn — phiên mới chỉ có thẻ "你好" đã chấm "Quên"', async ({
    page,
  }) => {
    await rateForgetThenPassItsDue(page);

    await backHomeLink(page).click();
    await expect(page).toHaveURL(HOME_URL);
    await openReviewFromHome(page);

    await expectQuestion(page, 1, 1);
    await expect(faceHanzi(page)).toHaveText('你好');
    await expect(hanziText(page, '谢谢')).toHaveCount(0);
  });
});

/** TC-S9.2-AC1-16: nhập `the-tu-la`, ôn "你好", thẻ của từ lạ giữ nguyên. */
const importUnknownWordAndReview = async (page: Page): Promise<void> => {
  await completeOnboarding(page);
  await openSettingsFromPath(page);
  await importAndOverwrite(page, reviewFixturePath('the-tu-la.json'));

  await page.goto(REVIEW_SESSION_PATH);

  await expectQuestion(page, 1, 1);
  await expect(faceHanzi(page)).toHaveText('你好');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await rate(page, 'Được');
  await expect(finishedText(page, 1)).toBeVisible();
};

const unknownCardInFile = async () => {
  const { cards } = await readBackupReviewPart(
    reviewFixturePath('the-tu-la.json'),
  );
  return cards.find((card) => card.wordId === UNKNOWN_WORD_ID);
};

test.describe('S9.2-AC1 Thẻ bị bỏ qua', () => {
  test('TC-S9.2-AC1-16: S9.2-AC1 Thẻ của từ không có trong app không được hỏi — chỉ hỏi "你好", thẻ từ lạ giữ nguyên', async ({
    page,
  }) => {
    await importUnknownWordAndReview(page);

    const expected = await unknownCardInFile();
    expect(expected).toBeDefined();
    const stored = (await readReviewCards(page)).find(
      (card) => card.wordId === UNKNOWN_WORD_ID,
    );
    expect(stored).toEqual({ ...expected, id: `${UNKNOWN_WORD_ID}:meaning` });
  });

  test('TC-S9.2-AC1-17: S9.2-AC1 Thẻ của từ không có trong app không được hỏi — file xuất vẫn có thẻ từ lạ như trong file nhập', async ({
    page,
  }) => {
    await importUnknownWordAndReview(page);

    const path = await exportFromSettings(page);
    const { cards } = await readBackupReviewPart(path);

    const expected = await unknownCardInFile();
    expect(expected).toBeDefined();
    expect(cards.find((card) => card.wordId === UNKNOWN_WORD_ID)).toEqual(
      expected,
    );
  });

  test('TC-S9.2-AC1-18: S9.2-AC1 Thẻ của từ không có trong app không được hỏi — chỉ có thẻ từ lạ thì báo chưa có thẻ', async ({
    page,
  }) => {
    await completeOnboarding(page);
    await openSettingsFromPath(page);
    await importAndOverwrite(page, reviewFixturePath('chi-the-tu-la.json'));

    await page.goto(REVIEW_SESSION_PATH);

    await expect(page.getByText(NO_CARDS_TEXT)).toBeVisible();
    await expect(backHomeLink(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Hiện đáp án' })).toHaveCount(
      0,
    );
  });

  test('TC-S9.2-AC1-19: S9.2-AC1 Thẻ đọc không được thì bỏ qua thẻ đó — chỉ hỏi "你好", không báo lỗi', async ({
    page,
  }) => {
    await seedReviewProgress(page, {
      cards: [newCard('你好', 'meaning'), newCard('谢谢', 'meaning')],
    });
    await seedRawCardRow(page, {
      id: '谢谢:meaning',
      wordId: '谢谢',
      facet: 'meaning',
      state: 'hỏng',
      due: 'không phải số',
    });

    await page.goto(REVIEW_SESSION_PATH);

    await expectQuestion(page, 1, 1);
    await expect(faceHanzi(page)).toHaveText('你好');
    await expect(page.getByText(LOAD_ERROR_TEXT)).toHaveCount(0);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});
