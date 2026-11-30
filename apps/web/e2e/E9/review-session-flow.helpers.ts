/**
 * Helper e2e S9.2 cho thao tác trên màn ôn tập (test-cases.md: "Chấm X", "Rời màn giữa phiên",
 * "Phiên có N thẻ"). Dữ liệu nạp sẵn và giả lập lỗi nằm ở `review-session.helpers.ts`.
 */
import type { CardFacet } from '@csk/shared';
import { expect, type Locator, type Page } from '@playwright/test';

import { HOME_URL } from '../E8/home.helpers';

import { readReviewCards, type ReviewCardRow } from './review-cards.helpers';
import { ON_TAP_DEN_HAN_NOW } from './review-session.helpers';

export const REVIEW_SESSION_PATH = '/review-session';
export const REVIEW_SESSION_URL = /\/review-session$/;
/** Thời điểm chung của các case có đồng hồ (trùng ngày đặt đồng hồ của `on-tap-den-han.json`). */
export const REVIEW_NOW = ON_TAP_DEN_HAN_NOW;
export const MINUTE_MS = 60_000;
export const DAY_MS = 86_400_000;

export const NO_CARDS_TEXT =
  'Bạn chưa có thẻ ôn tập. Học xong một bài để có thẻ.';
export const LOAD_ERROR_TEXT = 'Không tải được thẻ ôn tập.';

export type RatingName = 'Quên' | 'Khó' | 'Được' | 'Dễ';
export const RATING_NAMES: readonly RatingName[] = [
  'Quên',
  'Khó',
  'Được',
  'Dễ',
];

/** Mặt hỏi của thẻ chiều nghe (không có chữ để ghi). */
export const LISTENING_PROMPT = 'nghe';

export const counter = (page: Page, text: string): Locator =>
  page.getByText(text, { exact: true });

export const finishedText = (page: Page, count: number): Locator =>
  page.getByText(`Đã ôn xong ${count} thẻ.`, { exact: true });

export const showAnswerButton = (page: Page): Locator =>
  page.getByRole('button', { name: 'Hiện đáp án' });

export const ratingButton = (page: Page, name: RatingName): Locator =>
  page.getByRole('button', { name, exact: true });

export const listenButton = (page: Page): Locator =>
  page.getByRole('button', { name: 'Nghe', exact: true });

export const backHomeLink = (page: Page): Locator =>
  page.getByRole('link', { name: 'Về Trang chủ', exact: true });

export const homeReviewLink = (page: Page): Locator =>
  page.getByRole('link', { name: 'Ôn tập', exact: true });

/** Mặt thẻ đang hiện (mặt hỏi hoặc mặt đáp án). */
const reviewFace = (page: Page): Locator => page.locator('.review-face');

/** Chữ Hán đang hiện trên mặt thẻ. */
export const faceHanzi = (page: Page): Locator =>
  reviewFace(page).locator('.review-hanzi');

/** Ở Trang chủ, bấm "Ôn tập", chờ vào màn ôn tập. */
export const openReviewFromHome = async (page: Page): Promise<void> => {
  await expect(page).toHaveURL(HOME_URL);
  await homeReviewLink(page).click();
  await expect(page).toHaveURL(REVIEW_SESSION_URL);
};

/** Bấm "Về Trang chủ" của màn ôn tập, chờ vào Trang chủ. */
export const leaveToHome = async (page: Page): Promise<void> => {
  await backHomeLink(page).click();
  await expect(page).toHaveURL(HOME_URL);
};

/** Chờ mặt hỏi của thẻ thứ `position` trong phiên `total` thẻ. */
export const expectQuestion = async (
  page: Page,
  position: number,
  total: number,
): Promise<void> => {
  await expect(counter(page, `Thẻ ${position} / ${total}`)).toBeVisible();
  await expect(showAnswerButton(page)).toBeVisible();
};

/**
 * Nội dung mặt hỏi đang hiện: chữ Hán (chiều nghĩa), các nghĩa nối bằng " | " (chiều viết) hoặc
 * `LISTENING_PROMPT` (chiều nghe: chỉ có nút "Nghe").
 */
export const readPrompt = async (page: Page): Promise<string> => {
  const hanzi = faceHanzi(page);
  if ((await hanzi.count()) > 0) {
    return (await hanzi.innerText()).trim();
  }
  const meanings = reviewFace(page).locator('.review-meaning');
  if ((await meanings.count()) > 0) {
    return (await meanings.allInnerTexts())
      .map((text) => text.trim())
      .join(' | ');
  }
  await expect(listenButton(page)).toBeVisible();
  return LISTENING_PROMPT;
};

/** "Chấm X": bấm "Hiện đáp án" rồi bấm nút X. */
export const rate = async (page: Page, name: RatingName): Promise<void> => {
  await showAnswerButton(page).click();
  await ratingButton(page, name).click();
};

export interface ReviewedCard {
  prompt: string;
  answer: string;
}

/**
 * Ôn hết phiên `total` thẻ, mỗi thẻ: chờ "Thẻ i / total", ghi mặt hỏi, bấm "Hiện đáp án", ghi chữ
 * Hán ở mặt đáp án, chấm `name`. Cuối cùng chờ "Đã ôn xong `total` thẻ.".
 */
export const reviewAll = async (
  page: Page,
  total: number,
  name: RatingName = 'Được',
): Promise<ReviewedCard[]> => {
  const reviewed: ReviewedCard[] = [];
  for (let position = 1; position <= total; position += 1) {
    await expectQuestion(page, position, total);
    const prompt = await readPrompt(page);
    await showAnswerButton(page).click();
    await expect(ratingButton(page, name)).toBeVisible();
    const answer = (await faceHanzi(page).innerText()).trim();
    reviewed.push({ prompt, answer });
    await ratingButton(page, name).click();
  }
  await expect(finishedText(page, total)).toBeVisible();
  return reviewed;
};

/** Thẻ đã lưu của (từ, chiều), đọc từ phía test. */
export const readCard = async (
  page: Page,
  wordId: string,
  facet: CardFacet,
): Promise<ReviewCardRow> => {
  const card = (await readReviewCards(page)).find(
    (row) => row.wordId === wordId && row.facet === facet,
  );
  if (card === undefined) {
    throw new Error(`Không có thẻ ${wordId}:${facet}.`);
  }
  return card;
};

/** Ghi lại mọi hộp thoại gốc của trình duyệt (alert/confirm) mà trang mở. */
export const recordNativeDialogs = (page: Page): string[] => {
  const messages: string[] = [];
  page.on('dialog', (dialog) => {
    messages.push(dialog.message());
    void dialog.dismiss();
  });
  return messages;
};

/** Nhấn Tab tới khi `target` có focus (tối đa `maxPresses` lần); trả về đã tới được hay chưa. */
export const tabUntilFocused = async (
  page: Page,
  target: Locator,
  maxPresses = 20,
): Promise<boolean> => {
  for (let presses = 0; presses < maxPresses; presses += 1) {
    await page.keyboard.press('Tab');
    const isFocused = await target.evaluate(
      (element) => element === document.activeElement,
    );
    if (isFocused) {
      return true;
    }
  }
  return false;
};
