/**
 * e2e S9.2 Nút "Ôn tập" trên Trang chủ (test-cases.md: TC-S9.2-AC1-1…4, design D2, D13). Case có
 * mạng chặn service worker và phục vụ lộ trình mẫu S9.1 bằng `page.route`; case offline mở app một
 * lần khi có mạng để service worker điều khiển trang rồi mới `context.setOffline(true)`.
 */
import { expect, test, type Page } from '@playwright/test';

import {
  completeOnboarding,
  expectHomeScreen,
  learningPathLink,
  lessonTitle,
  nextLessonCard,
  startLessonLink,
  TIMEZONE,
  todayStudyText,
} from '../E8/home.helpers';
import { openOnceWithServiceWorker } from '../E8/offline-audio.helpers';

import {
  newCard,
  seedReviewProgress,
  serveReviewCardsPath,
} from './review-cards.helpers';

const REVIEW_SESSION_URL = /\/review-session$/;
const EMPTY_TEXT = 'Bạn chưa có thẻ ôn tập. Học xong một bài để có thẻ.';

const reviewLink = (page: Page) =>
  page.getByRole('link', { name: 'Ôn tập', exact: true });

test.use({ timezoneId: TIMEZONE });

test.describe('S9.2-AC1 Nút Ôn tập trên Trang chủ', () => {
  test.describe('có mạng', () => {
    test.use({ serviceWorkers: 'block' });

    test('TC-S9.2-AC1-1: S9.2-AC1 Mở màn ôn tập từ Trang chủ — bấm "Ôn tập" thì hiện "Thẻ 1 / 1"', async ({
      page,
    }) => {
      await serveReviewCardsPath(page);
      await seedReviewProgress(page, { cards: [newCard('你好', 'meaning')] });
      await page.goto('/');
      await expectHomeScreen(page);

      await reviewLink(page).click();

      await expect(page).toHaveURL(REVIEW_SESSION_URL);
      await expect(page.getByText('Thẻ 1 / 1', { exact: true })).toBeVisible();
    });

    test('TC-S9.2-AC1-2: S9.2-AC1 Nút Ôn tập hiện cả khi chưa có thẻ — vẫn có "Vào học", "Xem lộ trình" và các phần S8.1', async ({
      page,
    }) => {
      await completeOnboarding(page, 15);
      await expect(page).toHaveURL(/\/lessons\/intro-01$/);

      await page.goto('/');

      await expectHomeScreen(page);
      await expect(reviewLink(page)).toBeVisible();
      await expect(startLessonLink(page)).toBeVisible();
      await expect(learningPathLink(page)).toBeVisible();
      await expect(nextLessonCard(page)).toContainText(lessonTitle(0));
      await expect(todayStudyText(page)).toHaveText('Hôm nay: 0 / 15 phút');
    });

    test('TC-S9.2-AC1-4: S9.2-AC1 Mở màn ôn tập từ Trang chủ bằng bàn phím — Tab tới "Ôn tập" có viền focus, Enter vào màn ôn tập', async ({
      page,
    }) => {
      await serveReviewCardsPath(page);
      await seedReviewProgress(page, { cards: [newCard('你好', 'meaning')] });
      await page.goto('/');
      await expectHomeScreen(page);
      const link = reviewLink(page);
      await expect(link).toBeVisible();

      let isFocused = false;
      for (let presses = 0; presses < 15 && !isFocused; presses += 1) {
        await page.keyboard.press('Tab');
        isFocused = await link.evaluate(
          (element) => element === document.activeElement,
        );
      }
      expect(isFocused).toBe(true);
      const outlineStyle = await link.evaluate(
        (element) => getComputedStyle(element).outlineStyle,
      );
      expect(outlineStyle).not.toBe('none');

      await page.keyboard.press('Enter');

      await expect(page).toHaveURL(REVIEW_SESSION_URL);
      await expect(page.getByText('Thẻ 1 / 1', { exact: true })).toBeVisible();
    });
  });

  test('TC-S9.2-AC1-3: S9.2-AC1 Nút Ôn tập hiện cả khi chưa có thẻ — offline vẫn vào màn ôn tập, báo chưa có thẻ', async ({
    page,
    context,
  }) => {
    await openOnceWithServiceWorker(page);
    await seedReviewProgress(page);
    await expectHomeScreen(page);
    await page.close();

    await context.setOffline(true);
    const reopened = await context.newPage();
    await reopened.goto('/');
    await expectHomeScreen(reopened);
    await expect(reviewLink(reopened)).toBeVisible();

    await reviewLink(reopened).click();

    await expect(reopened).toHaveURL(REVIEW_SESSION_URL);
    await expect(reopened.getByText(EMPTY_TEXT)).toBeVisible();
    await expect(reopened.getByRole('alert')).toHaveCount(0);
  });
});
