/**
 * Helper e2e S9.2 cho "được đọc tự động lại" (test-cases.md TC-S9.2-AC1-38, TC-S9.2-AC2-23): trình
 * đọc màn hình đọc một `role="alert"` khi nó được chèn vào trang, nên mỗi lần thông báo được đọc lại
 * là một lần chèn mới một phần tử `role="alert"` có đúng chữ đó.
 */
import type { Page } from '@playwright/test';

declare global {
  interface Window {
    cskAlertInsertions?: string[];
  }
}

/** Từ giờ ghi lại chữ của mọi phần tử `role="alert"` được chèn vào trang (kể cả nằm trong khối mới). */
export const recordAlertInsertions = async (page: Page): Promise<void> => {
  await page.evaluate(() => {
    window.cskAlertInsertions = [];
    const record = (element: Element): void => {
      window.cskAlertInsertions?.push((element.textContent ?? '').trim());
    };
    new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) {
            return;
          }
          if (node.matches('[role="alert"]')) {
            record(node);
          }
          node.querySelectorAll('[role="alert"]').forEach(record);
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  });
};

/** Chữ của các `role="alert"` đã chèn từ lúc `recordAlertInsertions`, theo thứ tự. */
export const readAlertInsertions = (page: Page): Promise<string[]> =>
  page.evaluate(() => [...(window.cskAlertInsertions ?? [])]);
