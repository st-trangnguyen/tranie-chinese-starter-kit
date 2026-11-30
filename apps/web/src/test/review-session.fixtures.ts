import { vi } from 'vitest';

import type {
  CardFacet,
  Exercise,
  Lesson,
  ReviewCard,
  Word,
} from '@csk/shared';

import { createDatabase } from '@core/helpers/db.helper';
import { DexieProgressStore } from '@core/services/progress-store.service';
import type {
  ReviewRating,
  ReviewSession,
  WordPosition,
} from '@shared/models/review.model';
import { ReviewService } from '@shared/services/review.service';
import {
  createEmptyFsrsCard,
  fromFsrsCard,
} from '@shared/utils/fsrs-card.utils';
import {
  makeLesson,
  makeSource,
  makeWord,
} from '@test/content-service.fixtures';

/**
 * Fixture dùng chung cho test phiên ôn tập (S9.2, `ReviewService`). Thẻ "mới" dựng bằng
 * `fromFsrsCard(createEmptyFsrsCard)`, thẻ đã chấm dựng bằng `scheduleCard` thật (FSRS), không
 * viết tay trạng thái nhớ.
 */

export const MINUTE = 60_000;
export const DAY = 24 * 60 * MINUTE;

/** Từ có `id` và `hanzi` cùng là chữ Hán cho dễ đọc. */
export const wordOf = (hanzi: string): Word => ({ ...makeWord(hanzi), hanzi });

export const wordsByIdOf = (
  hanzis: readonly string[],
): ReadonlyMap<string, Word> =>
  new Map(hanzis.map((hanzi) => [hanzi, wordOf(hanzi)]));

/** Bài `id` của lộ trình với các câu `exercises` theo đúng thứ tự. */
export const lessonOf = (
  id: string,
  exercises: readonly Exercise[],
): Lesson => ({ ...makeLesson(id), exercises: [...exercises] });

/** Vị trí từ theo đúng thứ tự `hanzis` trong một bài (bài 0). */
export const positionsOf = (
  hanzis: readonly string[],
): ReadonlyMap<string, WordPosition> =>
  new Map(
    hanzis.map((hanzi, wordIndex) => [hanzi, { lessonIndex: 0, wordIndex }]),
  );

/** Thẻ "mới" (chưa chấm lần nào) tạo lúc `createdAt`. */
export const newCard = (
  wordId: string,
  facet: CardFacet,
  createdAt: number,
): ReviewCard => fromFsrsCard(wordId, facet, createEmptyFsrsCard(createdAt));

/** Thẻ tạo lúc `reviewedAt` rồi được chấm `rating` ngay lúc đó. */
export const reviewedCard = (
  wordId: string,
  facet: CardFacet,
  rating: ReviewRating,
  reviewedAt: number,
): ReviewCard =>
  new ReviewService().scheduleCard(
    newCard(wordId, facet, reviewedAt),
    rating,
    reviewedAt,
  );

/** `wordId:facet` theo thứ tự hỏi của phiên; phiên không `ready` cho chuỗi trạng thái. */
export const sessionOrderOf = (session: ReviewSession): string[] | string =>
  session.status === 'ready'
    ? session.items.map((item) => `${item.card.wordId}:${item.card.facet}`)
    : session.status;

interface OpenedReviewService {
  /** DB của `store`: ghi thẳng dòng thô (vd. dòng thẻ hỏng) mà `ProgressStore` không cho ghi. */
  db: ReturnType<typeof createDatabase>;
  store: DexieProgressStore;
  source: ReturnType<typeof makeSource>;
  service: ReviewService;
}

/**
 * `ReviewService` trên `DexieProgressStore` thật (DB tên ngẫu nhiên, fake-indexeddb) + `ContentSource`
 * giả (`makeSource`: lộ trình `ROOT`, từ có "你好", "谢谢", "人"). `lessons`: bài mà `getLesson(id)`
 * trả đúng theo id (id khác rơi về `makeLesson`). Thẻ có sẵn nạp bằng `store.addNewCards`.
 */
export const openReviewService = (
  lessons: readonly Lesson[] = [],
): OpenedReviewService => {
  const db = createDatabase(`test-${crypto.randomUUID()}`);
  const store = new DexieProgressStore(db);
  const source: ReturnType<typeof makeSource> = {
    ...makeSource(),
    getLesson: vi.fn(
      async (lessonId: string) =>
        lessons.find((lesson) => lesson.id === lessonId) ??
        makeLesson(lessonId),
    ),
  };
  return { db, store, source, service: new ReviewService(store, source) };
};

/** Thẻ đã chấm `rating` mà hạn ôn đúng bằng `due` (chọn lúc chấm lùi lại đúng một khoảng FSRS). */
export const reviewedCardDueAt = (
  wordId: string,
  facet: CardFacet,
  rating: ReviewRating,
  due: number,
): ReviewCard => {
  const probe = reviewedCard(wordId, facet, rating, due);
  return reviewedCard(wordId, facet, rating, due - (probe.due - due));
};
