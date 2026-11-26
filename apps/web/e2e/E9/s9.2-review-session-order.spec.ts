/**
 * e2e S9.2 Thứ tự hỏi các thẻ và vị trí của từ trong lộ trình (test-cases.md: TC-S9.2-AC1-11, 12,
 * 41–43, 46, 49; quy tắc Q1–Q4, V1–V3). Chặn service worker, lộ trình mẫu S9.1 qua `page.route`,
 * đồng hồ bắt đầu ở `REVIEW_NOW`.
 */
import { expect, test } from '@playwright/test';

import { completeOnboarding } from '../E7/intro-lessons.helpers';
import { runClockUntil } from '../E8/home.helpers';

import { finishReviewLesson } from './review-cards-lesson.helpers';
import {
  newCard,
  seedReviewProgress,
  serveReviewCardsPath,
} from './review-cards.helpers';
import {
  DAY_MS,
  expectQuestion,
  faceHanzi,
  leaveToHome,
  LISTENING_PROMPT,
  MINUTE_MS,
  openReviewFromHome,
  rate,
  readCard,
  readPrompt,
  REVIEW_NOW,
  REVIEW_SESSION_PATH,
  reviewAll,
} from './review-session-flow.helpers';
import { reviewedCardDueAt } from './review-session.helpers';

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: REVIEW_NOW });
  await serveReviewCardsPath(page);
});

test.describe('S9.2-AC1 Thứ tự hỏi các thẻ', () => {
  test('TC-S9.2-AC1-11: S9.2-AC1 Thẻ cùng hạn xếp theo chiều rồi theo lộ trình — xong bài mẫu A: nghĩa "你好", "谢谢" rồi nghe "你好", "谢谢"', async ({
    page,
  }) => {
    await completeOnboarding(page);
    await finishReviewLesson(page, 'a');
    await page.getByRole('link', { name: 'Trang chủ' }).click();
    await openReviewFromHome(page);

    const reviewed = await reviewAll(page, 4);

    expect(reviewed).toEqual([
      { prompt: '你好', answer: '你好' },
      { prompt: '谢谢', answer: '谢谢' },
      { prompt: LISTENING_PROMPT, answer: '你好' },
      { prompt: LISTENING_PROMPT, answer: '谢谢' },
    ]);
  });

  test('TC-S9.2-AC1-12: S9.2-AC1 Thẻ cùng hạn xếp theo chiều rồi theo lộ trình — "谢谢" nghe hạn sớm nhất trước, rồi "人" nghĩa, nghe, viết', async ({
    page,
  }) => {
    const yesterday = REVIEW_NOW - DAY_MS;
    await seedReviewProgress(page, {
      cards: [
        reviewedCardDueAt('人', 'writing', yesterday),
        reviewedCardDueAt('人', 'listening', yesterday),
        reviewedCardDueAt('人', 'meaning', yesterday),
        reviewedCardDueAt('谢谢', 'listening', REVIEW_NOW - 2 * DAY_MS),
      ],
    });
    await page.goto(REVIEW_SESSION_PATH);

    const reviewed = await reviewAll(page, 4);

    expect(reviewed.map((card) => card.answer)).toEqual([
      '谢谢',
      '人',
      '人',
      '人',
    ]);
    expect(reviewed[0]?.prompt).toBe(LISTENING_PROMPT);
    expect(reviewed[1]?.prompt).toBe('人');
    expect(reviewed[2]?.prompt).toBe(LISTENING_PROMPT);
    expect(reviewed[3]?.prompt).toContain('người');
    expect(reviewed[3]?.prompt).not.toContain('人');
  });

  test('TC-S9.2-AC1-41: S9.2-AC1 Thẻ đã chấm hỏi trước thẻ mới — "人" đã chấm trước "你好" mới tạo 3 ngày trước', async ({
    page,
  }) => {
    await seedReviewProgress(page, {
      cards: [
        reviewedCardDueAt('人', 'meaning', REVIEW_NOW - DAY_MS),
        newCard('你好', 'meaning', REVIEW_NOW - 3 * DAY_MS),
      ],
    });
    await page.goto(REVIEW_SESSION_PATH);

    await expectQuestion(page, 1, 2);
    await expect(faceHanzi(page)).toHaveText('人');
    await rate(page, 'Được');
    await expectQuestion(page, 2, 2);
    await expect(faceHanzi(page)).toHaveText('你好');
    await rate(page, 'Được');
    await expect(page.getByText('Đã ôn xong 2 thẻ.')).toBeVisible();
  });

  test('TC-S9.2-AC1-42: S9.2-AC1 Thẻ đã chấm hỏi trước thẻ mới — "人" viết đã chấm (hạn 1 phút trước) trước "你好" nghĩa mới', async ({
    page,
  }) => {
    await seedReviewProgress(page, {
      cards: [
        reviewedCardDueAt('人', 'writing', REVIEW_NOW - MINUTE_MS),
        newCard('你好', 'meaning'),
      ],
    });
    await page.goto(REVIEW_SESSION_PATH);

    await expectQuestion(page, 1, 2);
    const prompt = await readPrompt(page);
    expect(prompt).toContain('người');
    expect(prompt).not.toContain('人');
    await rate(page, 'Được');
    await expectQuestion(page, 2, 2);
    await expect(faceHanzi(page)).toHaveText('你好');
  });

  test('TC-S9.2-AC1-43: S9.2-AC1 Thẻ đã chấm hỏi trước thẻ mới — "你好" chấm "Quên" tới hạn lại thì hỏi trước "人" mới', async ({
    page,
  }) => {
    await seedReviewProgress(page, {
      cards: [newCard('你好', 'meaning'), newCard('人', 'meaning')],
    });
    await page.goto('/home');
    await openReviewFromHome(page);
    await expectQuestion(page, 1, 2);
    await expect(faceHanzi(page)).toHaveText('你好');
    await rate(page, 'Quên');
    await expectQuestion(page, 2, 2);
    await leaveToHome(page);

    await openReviewFromHome(page);
    await expectQuestion(page, 1, 1);
    await expect(faceHanzi(page)).toHaveText('人');
    await leaveToHome(page);

    const { due, state } = await readCard(page, '你好', 'meaning');
    expect(state).not.toBe('new');
    await runClockUntil(page, new Date(due));
    await openReviewFromHome(page);

    await expectQuestion(page, 1, 2);
    await expect(faceHanzi(page)).toHaveText('你好');
    await rate(page, 'Được');
    await expectQuestion(page, 2, 2);
    await expect(faceHanzi(page)).toHaveText('人');
  });

  test('TC-S9.2-AC1-49: S9.2-AC1 Thẻ mới tạo ở các lần khác nhau vẫn xếp theo chiều rồi theo lộ trình — lúc tạo không tính', async ({
    page,
  }) => {
    const firstCreated = REVIEW_NOW - 2 * DAY_MS;
    await seedReviewProgress(page, {
      cards: [
        newCard('谢谢', 'meaning', firstCreated),
        newCard('你好', 'listening', firstCreated + 5),
        newCard('你好', 'meaning', firstCreated + DAY_MS),
      ],
    });
    await page.goto(REVIEW_SESSION_PATH);

    const reviewed = await reviewAll(page, 3);

    expect(reviewed).toEqual([
      { prompt: '你好', answer: '你好' },
      { prompt: '谢谢', answer: '谢谢' },
      { prompt: LISTENING_PROMPT, answer: '你好' },
    ]);
  });
});

test.describe('S9.2-AC1 Vị trí của từ trong lộ trình', () => {
  test('TC-S9.2-AC1-46: S9.2-AC1 Vị trí của từ theo bài đầu tiên và câu đầu tiên chứa từ — "你好", "谢谢", "人", "妈", "马" dù "马" tạo sớm nhất', async ({
    page,
  }) => {
    const createdFrom = REVIEW_NOW - 10 * MINUTE_MS;
    const wordIds = ['马', '妈', '人', '谢谢', '你好'];
    await seedReviewProgress(page, {
      cards: wordIds.map((wordId, index) =>
        newCard(wordId, 'meaning', createdFrom + index * MINUTE_MS),
      ),
    });
    await page.goto(REVIEW_SESSION_PATH);

    const reviewed = await reviewAll(page, 5);

    expect(reviewed.map((card) => card.prompt)).toEqual([
      '你好',
      '谢谢',
      '人',
      '妈',
      '马',
    ]);
  });
});
