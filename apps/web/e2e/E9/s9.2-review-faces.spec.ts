/**
 * e2e S9.2 Mặt hỏi và mặt đáp án của màn ôn tập (test-cases.md: TC-S9.2-AC1-20, 21, 23, 24, 25, 26,
 * 27, 50). Chặn service worker, lộ trình mẫu S9.1 qua `page.route`. "Không có âm thanh nào phát" =
 * không lần gọi `HTMLMediaElement.play` nào (`installAudioRecorder`); "Audio không phát được" = chặn
 * file mp3 bằng `page.route` (design D13).
 */
import type { CardFacet } from '@csk/shared';
import { expect, test, type Page } from '@playwright/test';

import {
  installAudioRecorder,
  readAudioPlays,
} from '../E7/intro-lessons.helpers';
import { hidePinyinInSettings } from '../E8/settings-lesson.helpers';

import {
  blockAudioFiles,
  expectPlayedOnce,
  LISTEN_ERROR_TEXT,
  wordAudioPath,
} from './review-a11y.helpers';
import {
  newCard,
  seedReviewProgress,
  serveReviewCardsPath,
} from './review-cards.helpers';
import {
  expectQuestion,
  faceHanzi,
  listenButton,
  RATING_NAMES,
  ratingButton,
  REVIEW_SESSION_PATH,
  showAnswerButton,
} from './review-session-flow.helpers';

/** Thời gian chờ ở mặt hỏi để chắc không có audio tự phát (TC-S9.2-AC1-21). */
const AUTOPLAY_WAIT_MS = 2_000;

const screen = (page: Page) => page.locator('main');
const writingPad = (page: Page) => page.locator('.writing-pad');

const expectNoRatingButtons = async (page: Page): Promise<void> => {
  for (const name of RATING_NAMES) {
    await expect(ratingButton(page, name)).toHaveCount(0);
  }
};

const expectNotOnScreen = async (
  page: Page,
  texts: readonly string[],
): Promise<void> => {
  for (const text of texts) {
    await expect(screen(page)).not.toContainText(text);
  }
};

/** Nạp sẵn một thẻ "mới" của (từ, chiều), mở màn ôn tập ở mặt hỏi "Thẻ 1 / 1". */
const openSingleCard = async (
  page: Page,
  wordId: string,
  facet: CardFacet,
): Promise<void> => {
  await seedReviewProgress(page, { cards: [newCard(wordId, facet)] });
  await page.goto(REVIEW_SESSION_PATH);
  await expectQuestion(page, 1, 1);
};

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await serveReviewCardsPath(page);
  await installAudioRecorder(page);
});

test.describe('S9.2-AC1 Mặt hỏi theo chiều của thẻ', () => {
  test('TC-S9.2-AC1-20: S9.2-AC1 Thẻ chiều nghĩa hiện chữ, giấu nghĩa — hiện "你好" và "Hiện đáp án", không pinyin, nghĩa, nút chấm', async ({
    page,
  }) => {
    await openSingleCard(page, '你好', 'meaning');

    await expect(faceHanzi(page)).toHaveText('你好');
    await expect(showAnswerButton(page)).toBeVisible();
    await expectNotOnScreen(page, ['nǐ hǎo', 'xin chào']);
    await expectNoRatingButtons(page);
  });

  test('TC-S9.2-AC1-21: S9.2-AC1 Thẻ chiều nghe chỉ có nút Nghe — không tự phát, không lộ chữ; bấm "Nghe" phát âm "你好"', async ({
    page,
  }) => {
    await openSingleCard(page, '你好', 'listening');
    await page.waitForTimeout(AUTOPLAY_WAIT_MS);

    await expect(listenButton(page)).toBeVisible();
    await expect(showAnswerButton(page)).toBeVisible();
    expect(await readAudioPlays(page)).toEqual([]);
    await expectNotOnScreen(page, ['你好', 'nǐ hǎo', 'xin chào']);

    await listenButton(page).click();

    await expectPlayedOnce(page, 0, wordAudioPath('你好'));
  });

  test('TC-S9.2-AC1-23: S9.2-AC1 Thẻ chiều viết hiện nghĩa, giấu chữ — hiện "người", không "人", "rén", không khung viết', async ({
    page,
  }) => {
    await openSingleCard(page, '人', 'writing');

    await expect(screen(page)).toContainText('người');
    await expect(showAnswerButton(page)).toBeVisible();
    await expectNotOnScreen(page, ['人', 'rén']);
    await expect(writingPad(page)).toHaveCount(0);
  });

  test('TC-S9.2-AC1-50: S9.2-AC1 Thẻ chiều viết hiện mọi nghĩa của từ — "cảm ơn" và "cảm ơn bạn", không "谢谢", "xièxie"', async ({
    page,
  }) => {
    await openSingleCard(page, '谢谢', 'writing');

    await expect(page.getByText('cảm ơn', { exact: true })).toBeVisible();
    await expect(page.getByText('cảm ơn bạn', { exact: true })).toBeVisible();
    await expect(showAnswerButton(page)).toBeVisible();
    await expectNotOnScreen(page, ['谢谢', 'xièxie']);
    await expect(writingPad(page)).toHaveCount(0);
  });
});

test.describe('S9.2-AC1 Hiện đáp án', () => {
  const FACETS: readonly CardFacet[] = ['meaning', 'listening', 'writing'];

  FACETS.forEach((facet) => {
    test(`TC-S9.2-AC1-24: S9.2-AC1 Hiện đáp án — thẻ "你好" chiều ${facet}: hiện "你好", "nǐ hǎo", "xin chào", nút "Nghe", không tự phát`, async ({
      page,
    }) => {
      await openSingleCard(page, '你好', facet);

      await showAnswerButton(page).click();

      await expect(faceHanzi(page)).toHaveText('你好');
      await expect(page.getByText('nǐ hǎo', { exact: true })).toBeVisible();
      await expect(page.getByText('xin chào', { exact: true })).toBeVisible();
      await expect(listenButton(page)).toBeVisible();
      await expect(showAnswerButton(page)).toHaveCount(0);
      await page.waitForTimeout(AUTOPLAY_WAIT_MS);
      expect(await readAudioPlays(page)).toEqual([]);
    });
  });

  test('TC-S9.2-AC1-25: S9.2-AC1 Hiện đáp án — "谢谢" hiện "xièxie", cả "cảm ơn" và "cảm ơn bạn"', async ({
    page,
  }) => {
    await openSingleCard(page, '谢谢', 'meaning');

    await showAnswerButton(page).click();

    await expect(faceHanzi(page)).toHaveText('谢谢');
    await expect(page.getByText('xièxie', { exact: true })).toBeVisible();
    await expect(page.getByText('cảm ơn', { exact: true })).toBeVisible();
    await expect(page.getByText('cảm ơn bạn', { exact: true })).toBeVisible();
  });

  test('TC-S9.2-AC1-26: S9.2-AC1 Tắt Hiện pinyin không đổi màn ôn tập — mặt đáp án vẫn hiện "nǐ hǎo"', async ({
    page,
  }) => {
    await seedReviewProgress(page, { cards: [newCard('你好', 'meaning')] });
    await hidePinyinInSettings(page);
    await page.goto(REVIEW_SESSION_PATH);
    await expectQuestion(page, 1, 1);

    await showAnswerButton(page).click();

    await expect(faceHanzi(page)).toHaveText('你好');
    await expect(page.getByText('nǐ hǎo', { exact: true })).toBeVisible();
  });
});

test.describe('S9.2-AC1 Thẻ chiều nghe khi audio không phát được', () => {
  test('TC-S9.2-AC1-27: S9.2-AC1 Thẻ chiều nghe khi audio không phát được — mỗi lần "Nghe" báo lỗi tự đọc, vẫn hiện đáp án và chấm được', async ({
    page,
  }) => {
    await blockAudioFiles(page);
    await seedReviewProgress(page, {
      cards: [newCard('你好', 'listening'), newCard('人', 'listening')],
    });
    await page.goto(REVIEW_SESSION_PATH);
    await expectQuestion(page, 1, 2);
    const alert = page.getByRole('alert');

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      await listenButton(page).click();
      await expect
        .poll(async () => (await readAudioPlays(page)).length)
        .toBe(attempt);
      await expect(alert).toHaveText(LISTEN_ERROR_TEXT);
      await expect(alert).toHaveCount(1);
      await expect(listenButton(page)).toBeEnabled();
    }

    await expect(showAnswerButton(page)).toBeEnabled();
    await showAnswerButton(page).click();
    await ratingButton(page, 'Khó').click();

    await expectQuestion(page, 2, 2);
  });
});
