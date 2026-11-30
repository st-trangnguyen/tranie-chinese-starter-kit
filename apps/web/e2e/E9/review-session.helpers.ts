/**
 * Helper e2e S9.2 Ôn tập theo lịch (design D13). Dùng cùng helper S9.1 (`review-cards.helpers.ts`,
 * `review-cards-backup.helpers.ts`); file này chỉ thêm phần S9.2 cần: thẻ đã chấm với hạn tùy ý,
 * dòng thẻ hỏng, và "lỗi tải" bằng cách bọc đọc bảng `cards`.
 */
import type { CardFacet, ReviewCard } from '@csk/shared';
import { expect, type Page } from '@playwright/test';

import { reviewedOnceCard } from './review-cards.helpers';

const DB_NAME = 'tranie-chinese';
const CARDS_STORE = 'cards';
const DAY_MS = 86_400_000;

/**
 * Thời điểm cần đặt đồng hồ khi dùng `on-tap-den-han.json`: 2026-12-01 09:00 giờ Việt Nam
 * (02:00 UTC). So với lúc này: "你" nghĩa tới hạn từ hôm qua, "谢谢" nghĩa từ 3 ngày trước,
 * "人" nghĩa còn 2 ngày nữa.
 */
export const ON_TAP_DEN_HAN_NOW = Date.UTC(2026, 11, 1, 2);

/**
 * Thẻ đã chấm (trạng thái `review`, field FSRS của `reviewedOnceCard`) với ngày ôn tiếp theo `due`;
 * lần ôn trước cách `due` đúng `scheduledDays` ngày.
 */
export const reviewedCardDueAt = (
  wordId: string,
  facet: CardFacet,
  due: number,
): ReviewCard => {
  const base = reviewedOnceCard(wordId, facet);
  return {
    ...base,
    due,
    lastReview: due - base.scheduledDays * DAY_MS,
  };
};

const hasCardsStore = (page: Page): Promise<boolean> =>
  page.evaluate(
    ({ dbName, name }) =>
      new Promise<boolean>((resolve) => {
        const request = indexedDB.open(dbName);
        request.onsuccess = () => {
          const db = request.result;
          const isReady = db.objectStoreNames.contains(name);
          db.close();
          resolve(isReady);
        };
        request.onerror = () => resolve(false);
      }),
    { dbName: DB_NAME, name: CARDS_STORE },
  );

/** Dòng thô ghi thẳng vào bảng `cards`; `id` là khóa của bảng. */
export type RawCardRow = Readonly<Record<string, unknown>> & {
  readonly id: string;
};

/**
 * Ghi thẳng một dòng (có thể sai `reviewCardSchema`) vào bảng `cards`, không qua app. Trang phải đã
 * mở app (vd. sau `seedReviewProgress`); không tải lại trang, test tự điều hướng sau đó.
 */
export const seedRawCardRow = async (
  page: Page,
  row: RawCardRow,
): Promise<void> => {
  await expect.poll(() => hasCardsStore(page)).toBe(true);
  await page.evaluate(
    ({ dbName, name, value }) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open(dbName);
        request.onerror = () => reject(new Error('Không mở được IndexedDB.'));
        request.onsuccess = () => {
          const db = request.result;
          const transaction = db.transaction(name, 'readwrite');
          transaction.objectStore(name).put(value);
          transaction.oncomplete = () => {
            db.close();
            resolve();
          };
          transaction.onerror = () => {
            db.close();
            reject(new Error('Không ghi được dòng thẻ thô.'));
          };
        };
      }),
    { dbName: DB_NAME, name: CARDS_STORE, value: { ...row } },
  );
};

const BREAK_REVIEW_READS_KEY = 'csk-e2e-break-review-reads';

declare global {
  interface Window {
    cskReviewReadGuardInstalled?: boolean;
  }
}

/**
 * Bọc `getAll`/`openCursor` của `IDBObjectStore.prototype` (mẫu `breakReviewWrites`): đọc bảng
 * `cards` khi cờ trong `sessionStorage` bật thì throw `UnknownError`.
 */
const installReviewReadGuard = ({
  key,
  storeName,
}: {
  key: string;
  storeName: string;
}): void => {
  if (window.cskReviewReadGuardInstalled === true) {
    return;
  }
  window.cskReviewReadGuardInstalled = true;
  ['getAll', 'openCursor'].forEach((methodName) => {
    const original: unknown = Reflect.get(IDBObjectStore.prototype, methodName);
    if (typeof original !== 'function') {
      return;
    }
    Reflect.set(
      IDBObjectStore.prototype,
      methodName,
      function guarded(this: IDBObjectStore, ...args: unknown[]): unknown {
        if (this.name === storeName && sessionStorage.getItem(key) === '1') {
          throw new DOMException(`E2E: đọc ${this.name} lỗi`, 'UnknownError');
        }
        return Reflect.apply(original, this, args);
      },
    );
  });
};

const GUARD_ARGS = { key: BREAK_REVIEW_READS_KEY, storeName: CARDS_STORE };

/**
 * Từ giờ mọi lần đọc bảng `cards` của trang đều lỗi (kể cả sau khi tải lại trang). Trong lúc này
 * `readReviewCards` của test cũng lỗi: gọi `restoreReviewReads` trước khi đọc thẻ từ phía test.
 */
export const breakReviewReads = async (page: Page): Promise<void> => {
  await page.addInitScript(installReviewReadGuard, GUARD_ARGS);
  await page.evaluate(installReviewReadGuard, GUARD_ARGS);
  await page.evaluate((key) => {
    sessionStorage.setItem(key, '1');
  }, BREAK_REVIEW_READS_KEY);
};

/** Đọc bảng `cards` chạy lại bình thường. */
export const restoreReviewReads = async (page: Page): Promise<void> => {
  await page.evaluate((key) => {
    sessionStorage.removeItem(key);
  }, BREAK_REVIEW_READS_KEY);
};
