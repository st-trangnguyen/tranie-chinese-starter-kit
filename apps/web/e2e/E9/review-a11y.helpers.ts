/**
 * Helper e2e S9.2 cho mặt thẻ, audio và bàn phím của màn ôn tập (test-cases.md: "Không có âm thanh nào
 * phát", "Audio không phát được", "Tên đọc được", "Không nằm trong thứ tự Tab", viền focus).
 */
import { expect, type Locator, type Page, type Route } from '@playwright/test';

import { readAudioPlays, readBuiltWords } from '../E7/intro-lessons.helpers';

import { withExtraWords } from './review-cards.content';

/** Câu báo không phát được audio, cùng câu nghe trong bài (S4.4). */
export const LISTEN_ERROR_TEXT = 'Không phát được audio.';

/** Đường dẫn audio của từ trong `words.json` mà lộ trình mẫu phục vụ (vd. `audio/….mp3`). */
export const wordAudioPath = (wordId: string): string => {
  const word = withExtraWords(readBuiltWords()).find(
    (candidate) => candidate.id === wordId,
  );
  if (word === undefined) {
    throw new Error(`Không có từ ${wordId} trong words.json.`);
  }
  return word.audio;
};

const escapeRegExp = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** "Audio không phát được": chặn mọi file mp3 (thay cho tắt mạng, design D13). */
export const blockAudioFiles = async (page: Page): Promise<void> => {
  await page.route('**/*.mp3', (route: Route) => route.abort('failed'));
};

/** Chờ đúng một lần phát mới (sau `playsBefore` lần) của audio `path`, phát được (thời lượng > 0). */
export const expectPlayedOnce = async (
  page: Page,
  playsBefore: number,
  path: string,
): Promise<void> => {
  await expect
    .poll(async () => (await readAudioPlays(page)).length)
    .toBe(playsBefore + 1);
  await expect
    .poll(async () => (await readAudioPlays(page)).at(-1)?.duration ?? 0, {
      message: `${path} phải phát được (thời lượng > 0)`,
    })
    .toBeGreaterThan(0);
  const last = (await readAudioPlays(page)).at(-1);
  expect(last?.error ?? null).toBeNull();
  expect(last?.src ?? '').toMatch(new RegExp(`/${escapeRegExp(path)}$`));
};

/** Phần tử `target` đang có focus và có viền focus nhìn thấy (computed `outline-style` khác `none`). */
export const expectFocusRing = async (target: Locator): Promise<void> => {
  await expect(target).toBeFocused();
  const outline = await target.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: style.outlineWidth };
  });
  expect(outline.style).not.toBe('none');
  expect(outline.width).not.toBe('0px');
};

const isFocused = (target: Locator): Promise<boolean> =>
  target.evaluate((element) => element === document.activeElement);

/**
 * "Không nằm trong thứ tự Tab": nhấn Tab rồi Shift+Tab mỗi chiều `presses` lần (hơn một vòng các phần
 * tử của màn), focus không lần nào dừng ở `region`.
 */
export const expectNotInTabOrder = async (
  page: Page,
  region: Locator,
  presses = 20,
): Promise<void> => {
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let press = 0; press < presses; press += 1) {
      await page.keyboard.press(key);
      expect(await isFocused(region), `${key} lần ${press + 1}`).toBe(false);
    }
  }
};

/** Nhấn Tab tới khi `target` có focus (tối đa `maxPresses` lần), rồi kiểm viền focus. */
export const tabToWithRing = async (
  page: Page,
  target: Locator,
  maxPresses = 20,
): Promise<void> => {
  for (let press = 0; press < maxPresses; press += 1) {
    await page.keyboard.press('Tab');
    if (await isFocused(target)) {
      await expectFocusRing(target);
      return;
    }
  }
  throw new Error(`Tab ${maxPresses} lần không tới được phần tử.`);
};
