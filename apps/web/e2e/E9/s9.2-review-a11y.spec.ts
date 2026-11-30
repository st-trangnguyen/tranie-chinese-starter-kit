/**
 * e2e S9.2 Nút chấm, bàn phím và focus của màn ôn tập (test-cases.md: TC-S9.2-AC2-1, 2, 15, 16, 18,
 * 19). Chặn service worker, lộ trình mẫu S9.1 qua `page.route`. "Tên đọc được" kiểm qua cây trợ năng
 * (`toHaveAccessibleName`, `ariaSnapshot`); viền focus = computed `outline-style` khác `none`.
 * Trạng thái kết thúc (TC-S9.2-AC2-17): `s9.2-review-a11y-end-states.spec.ts`.
 */
import type { ReviewCard } from '@csk/shared';
import { expect, test, type Locator, type Page } from '@playwright/test';

import { installAudioRecorder } from '../E7/intro-lessons.helpers';

import {
  expectFocusRing,
  expectNotInTabOrder,
  expectPlayedOnce,
  tabToWithRing,
  wordAudioPath,
} from './review-a11y.helpers';
import {
  newCard,
  seedReviewProgress,
  serveReviewCardsPath,
} from './review-cards.helpers';
import {
  counter,
  expectQuestion,
  finishedText,
  listenButton,
  rate,
  RATING_NAMES,
  ratingButton,
  readCard,
  REVIEW_SESSION_PATH,
  showAnswerButton,
} from './review-session-flow.helpers';

const reviewFace = (page: Page): Locator => page.locator('.review-face');

const ratingButtons = (page: Page): Locator =>
  page.getByRole('button').filter({ hasText: /^(Quên|Khó|Được|Dễ)$/ });

/** Nạp sẵn `cards`, mở màn ôn tập ở mặt hỏi "Thẻ 1 / N". */
const openSession = async (
  page: Page,
  cards: readonly ReviewCard[],
): Promise<void> => {
  await seedReviewProgress(page, { cards });
  await page.goto(REVIEW_SESSION_PATH);
  await expectQuestion(page, 1, cards.length);
};

/** Các đoạn chữ `texts` xuất hiện theo đúng thứ tự trong cây trợ năng của `region`. */
const expectReadInOrder = async (
  region: Locator,
  texts: readonly string[],
): Promise<void> => {
  const snapshot = await region.ariaSnapshot();
  const positions = texts.map((text) => snapshot.indexOf(text));
  positions.forEach((position, index) => {
    expect(position, `"${texts[index]}" trong ${snapshot}`).toBeGreaterThan(-1);
  });
  expect(positions).toEqual(positions.toSorted((left, right) => left - right));
};

test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await serveReviewCardsPath(page);
});

test.describe('S9.2-AC2 Chưa hiện đáp án thì chưa chấm được', () => {
  test('TC-S9.2-AC2-1: S9.2-AC2 Chưa hiện đáp án thì chưa chấm được — mặt hỏi của ba chiều không có nút chấm', async ({
    page,
  }) => {
    await openSession(page, [
      newCard('你好', 'meaning'),
      newCard('你好', 'listening'),
      newCard('人', 'writing'),
    ]);

    for (let position = 1; position <= 3; position += 1) {
      await expectQuestion(page, position, 3);
      for (const name of RATING_NAMES) {
        await expect(ratingButton(page, name)).toHaveCount(0);
      }
      await rate(page, 'Được');
    }
    await expect(finishedText(page, 3)).toBeVisible();
  });
});

test.describe('S9.2-AC2 Hiện đáp án thì có 4 nút chấm', () => {
  test('TC-S9.2-AC2-2: S9.2-AC2 Hiện đáp án thì có 4 nút chấm — "Quên", "Khó", "Được", "Dễ" theo thứ tự hiển thị và thứ tự Tab', async ({
    page,
  }) => {
    await openSession(page, [newCard('你好', 'meaning')]);

    await showAnswerButton(page).click();

    const buttons = ratingButtons(page);
    await expect(buttons).toHaveCount(4);
    expect((await buttons.allInnerTexts()).map((text) => text.trim())).toEqual([
      ...RATING_NAMES,
    ]);
    const boxes = await Promise.all(
      RATING_NAMES.map((name) => ratingButton(page, name).boundingBox()),
    );
    boxes.slice(1).forEach((box, index) => {
      const previous = boxes[index];
      expect(box).not.toBeNull();
      expect(previous).not.toBeNull();
      if (box === null || previous === null) {
        return;
      }
      const isSameRowToRight =
        Math.abs(box.y - previous.y) < 1 && box.x > previous.x;
      const isBelow = box.y >= previous.y + previous.height;
      expect(isSameRowToRight || isBelow, RATING_NAMES[index + 1]).toBe(true);
    });

    await tabToWithRing(page, ratingButton(page, 'Quên'));
    for (const name of RATING_NAMES.slice(1)) {
      await page.keyboard.press('Tab');
      await expectFocusRing(ratingButton(page, name));
    }
  });
});

test.describe('S9.2-AC2 Ôn một thẻ chỉ bằng bàn phím', () => {
  test('TC-S9.2-AC2-15: S9.2-AC2 Ôn một thẻ chỉ bằng bàn phím — Enter ở "Hiện đáp án", Space ở "Khó" thì chấm "Khó", sang "Thẻ 2 / 2"', async ({
    page,
  }) => {
    await openSession(page, [
      newCard('你好', 'meaning'),
      newCard('谢谢', 'meaning'),
    ]);

    await tabToWithRing(page, showAnswerButton(page));
    await page.keyboard.press('Enter');
    await expect(ratingButton(page, 'Khó')).toBeVisible();
    await tabToWithRing(page, ratingButton(page, 'Khó'));
    await page.keyboard.press('Space');

    await expectQuestion(page, 2, 2);
    await expect
      .poll(async () => (await readCard(page, '你好', 'meaning')).state)
      .not.toBe('new');
  });

  test('TC-S9.2-AC2-16: S9.2-AC2 Ôn một thẻ chỉ bằng bàn phím — thẻ nghe: Enter/Space ở "Nghe" phát âm, Space "Hiện đáp án", Enter "Dễ"', async ({
    page,
  }) => {
    await installAudioRecorder(page);
    await openSession(page, [
      newCard('你好', 'listening'),
      newCard('人', 'listening'),
    ]);
    const audioPath = wordAudioPath('你好');

    await tabToWithRing(page, listenButton(page));
    await page.keyboard.press('Enter');
    await expectPlayedOnce(page, 0, audioPath);

    await tabToWithRing(page, showAnswerButton(page));
    await page.keyboard.press('Space');
    await expect(ratingButton(page, 'Dễ')).toBeVisible();

    await tabToWithRing(page, listenButton(page));
    await page.keyboard.press('Space');
    await expectPlayedOnce(page, 1, audioPath);

    await tabToWithRing(page, ratingButton(page, 'Dễ'));
    await page.keyboard.press('Enter');

    await expectQuestion(page, 2, 2);
  });
});

test.describe('S9.2-AC2 Focus không rơi khi đổi mặt thẻ', () => {
  test('TC-S9.2-AC2-18: S9.2-AC2 Focus không rơi khi đổi mặt thẻ — "Hiện đáp án" thì focus mặt đáp án "Đáp án…", chấm thì focus mặt hỏi "Thẻ 2 / 2 谢谢"', async ({
    page,
  }) => {
    await openSession(page, [
      newCard('你好', 'meaning'),
      newCard('谢谢', 'meaning'),
    ]);

    await tabToWithRing(page, showAnswerButton(page));
    await page.keyboard.press('Enter');

    const answerFace = reviewFace(page);
    await expect(ratingButton(page, 'Được')).toBeVisible();
    await expectFocusRing(answerFace);
    for (const name of RATING_NAMES) {
      await expect(ratingButton(page, name)).not.toBeFocused();
    }
    await expect(answerFace).toHaveAccessibleName(/^Đáp án/);
    await expectReadInOrder(answerFace, [
      'Đáp án',
      '你好',
      'nǐ hǎo',
      'xin chào',
    ]);
    await expectNotInTabOrder(page, answerFace);

    await tabToWithRing(page, ratingButton(page, 'Được'));
    await page.keyboard.press('Enter');

    await expect(counter(page, 'Thẻ 2 / 2')).toBeVisible();
    const questionFace = reviewFace(page);
    await expectFocusRing(questionFace);
    await expect(questionFace).toHaveAccessibleName(/^Thẻ 2 \/ 2\s*谢谢/);
    await expectNotInTabOrder(page, questionFace);
  });

  test('TC-S9.2-AC2-19: S9.2-AC2 Focus không rơi khi đổi mặt thẻ — chấm thẻ cuối thì focus ở "Đã ôn xong 1 thẻ.", không trong thứ tự Tab', async ({
    page,
  }) => {
    await openSession(page, [newCard('你好', 'meaning')]);

    await tabToWithRing(page, showAnswerButton(page));
    await page.keyboard.press('Enter');
    await expect(ratingButton(page, 'Được')).toBeVisible();
    await tabToWithRing(page, ratingButton(page, 'Được'));
    await page.keyboard.press('Enter');

    const message = finishedText(page, 1);
    await expect(message).toBeVisible();
    await expectFocusRing(message);
    await expect(message).toHaveAccessibleName('Đã ôn xong 1 thẻ.');
    await expectNotInTabOrder(page, message);
  });
});
