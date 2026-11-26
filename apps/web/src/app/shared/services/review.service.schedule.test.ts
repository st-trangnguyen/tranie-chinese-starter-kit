/**
 * Bảng mẫu xếp lịch FSRS tính bằng `ts-fsrs 6.0.0` (khóa trong `pnpm-lock.yaml`), tham số mặc định,
 * `enable_fuzz: false`. Nâng phiên bản `ts-fsrs` thì bảng mẫu dưới đây phải được tính lại và cập nhật
 * có chủ đích trong cùng thay đổi.
 */
import { describe, expect, it } from 'vitest';

import type { ReviewCard } from '@csk/shared';

import { REVIEW_RATINGS, type ReviewRating } from '@shared/models/review.model';

import { ReviewService } from './review.service';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Thời điểm cố định: 2026-01-05T01:00:00.000Z. */
const T0 = Date.UTC(2026, 0, 5, 1, 0, 0);

/** Thẻ "mới" tạo lúc `T0` (như `createEmptyCard` của `ts-fsrs`). */
const NEW_CARD: ReviewCard = {
  wordId: '你好',
  facet: 'meaning',
  state: 'new',
  due: T0,
  stability: 0,
  difficulty: 0,
  elapsedDays: 0,
  scheduledDays: 0,
  learningSteps: 0,
  reps: 0,
  lapses: 0,
};

/** Thẻ "mới" ở trên sau khi chấm "Được" lúc `T0` (giá trị `ts-fsrs 6.0.0`). */
const REVIEWED_ONCE_CARD: ReviewCard = {
  wordId: '你好',
  facet: 'meaning',
  state: 'learning',
  due: T0 + 10 * MINUTE,
  stability: 2.3065,
  difficulty: 2.11810397,
  elapsedDays: 0,
  scheduledDays: 0,
  learningSteps: 1,
  reps: 1,
  lapses: 0,
  lastReview: T0,
};

/** Thẻ đã chấm một lần được chấm tiếp đúng lúc đến hạn. */
const T1 = REVIEWED_ONCE_CARD.due;

/** Thẻ đã ôn 4 lần (ở trạng thái "ôn"), chấm đúng lúc đến hạn sau 10 ngày. */
const REVIEWED_MANY_CARD: ReviewCard = {
  wordId: '谢谢',
  facet: 'meaning',
  state: 'review',
  due: T0 + 30 * DAY,
  stability: 12.5,
  difficulty: 4.8,
  elapsedDays: 0,
  scheduledDays: 10,
  learningSteps: 0,
  reps: 4,
  lapses: 0,
  lastReview: T0 + 20 * DAY,
};

/** Thời điểm chấm thẻ đã ôn nhiều lần (đúng lúc đến hạn). */
const T_MANY = REVIEWED_MANY_CARD.due;

interface ScheduleSample {
  rating: ReviewRating;
  state: ReviewCard['state'];
  due: number;
}

const NEW_CARD_SAMPLES: readonly ScheduleSample[] = [
  { rating: 'again', state: 'learning', due: T0 + 1 * MINUTE },
  { rating: 'hard', state: 'learning', due: T0 + 5.5 * MINUTE },
  { rating: 'good', state: 'learning', due: T0 + 10 * MINUTE },
  { rating: 'easy', state: 'review', due: T0 + 8 * DAY },
];

const REVIEWED_ONCE_SAMPLES: readonly ScheduleSample[] = [
  { rating: 'again', state: 'learning', due: T1 + 1 * MINUTE },
  { rating: 'hard', state: 'learning', due: T1 + 5.5 * MINUTE },
  { rating: 'good', state: 'review', due: T1 + 2 * DAY },
  { rating: 'easy', state: 'review', due: T1 + 4 * DAY },
];

describe('ReviewService — Phần 2 (xếp lịch FSRS)', () => {
  const service = new ReviewService();

  it.each(NEW_CARD_SAMPLES)(
    'S9.2-AC3 Ngày ôn tiếp theo khớp FSRS: thẻ "mới" chấm "$rating" khớp bảng mẫu',
    ({ rating, state, due }) => {
      const scheduled = service.scheduleCard(NEW_CARD, rating, T0);

      expect({ state: scheduled.state, due: scheduled.due }).toEqual({
        state,
        due,
      });
      expect(scheduled).toMatchObject({
        wordId: '你好',
        facet: 'meaning',
        lastReview: T0,
      });
    },
  );

  it.each(REVIEWED_ONCE_SAMPLES)(
    'S9.2-AC3 Ngày ôn tiếp theo khớp FSRS: thẻ đã chấm "Được" một lần chấm "$rating" khớp bảng mẫu',
    ({ rating, state, due }) => {
      const scheduled = service.scheduleCard(REVIEWED_ONCE_CARD, rating, T1);

      expect({ state: scheduled.state, due: scheduled.due }).toEqual({
        state,
        due,
      });
      expect(scheduled).toMatchObject({
        wordId: '你好',
        facet: 'meaning',
        lastReview: T1,
      });
    },
  );

  it('S9.2-AC3 Ngày ôn tiếp theo khớp FSRS: chạy lại cùng đầu vào cho đúng cùng kết quả', () => {
    const cases = [
      { card: NEW_CARD, now: T0 },
      { card: REVIEWED_ONCE_CARD, now: T1 },
    ];
    const runAll = (): ReviewCard[] =>
      cases.flatMap(({ card, now }) =>
        REVIEW_RATINGS.map((rating) => service.scheduleCard(card, rating, now)),
      );

    const first = runAll();
    const second = runAll();

    expect(second).toEqual(first);
    expect(first.every((card) => card.state !== 'new')).toBe(true);
  });

  describe('S9.2-AC3 Mức cao hơn không cho ngày ôn sớm hơn', () => {
    const scheduleAll = (card: ReviewCard, now: number): ReviewCard[] =>
      REVIEW_RATINGS.map((rating) => service.scheduleCard(card, rating, now));

    const ORDER_CASES = [
      { name: 'thẻ "mới"', card: NEW_CARD, now: T0 },
      { name: 'thẻ đã ôn nhiều lần', card: REVIEWED_MANY_CARD, now: T_MANY },
    ];

    it.each(ORDER_CASES)(
      'S9.2-AC3 Mức cao hơn không cho ngày ôn sớm hơn: $name — "Quên" ≤ "Khó" ≤ "Được" ≤ "Dễ"',
      ({ card, now }) => {
        const dues = scheduleAll(card, now).map((scheduled) => scheduled.due);
        const sorted = [...dues].sort((a, b) => a - b);

        expect(dues).toEqual(sorted);
      },
    );

    it.each(ORDER_CASES)(
      'S9.2-AC3 Mức cao hơn không cho ngày ôn sớm hơn: $name — mọi ngày ôn sau lúc chấm, không còn "mới"',
      ({ card, now }) => {
        const scheduledCards = scheduleAll(card, now);

        for (const scheduled of scheduledCards) {
          expect(scheduled.due).toBeGreaterThan(now);
          expect(scheduled.state).not.toBe('new');
        }
      },
    );

    it('S9.2-AC3 Mức cao hơn không cho ngày ôn sớm hơn: thẻ "mới" có bước học ngắn', () => {
      const [again, hard, good, easy] = scheduleAll(NEW_CARD, T0).map(
        (scheduled) => scheduled.due - T0,
      );

      // "Quên" ~1 phút, "Khó" ~6 phút, "Được" ~10 phút, "Dễ" ≥ 1 ngày.
      expect(again).toBeGreaterThanOrEqual(0.5 * MINUTE);
      expect(again).toBeLessThanOrEqual(2 * MINUTE);
      expect(hard).toBeGreaterThanOrEqual(4 * MINUTE);
      expect(hard).toBeLessThanOrEqual(8 * MINUTE);
      expect(good).toBeGreaterThanOrEqual(8 * MINUTE);
      expect(good).toBeLessThanOrEqual(12 * MINUTE);
      expect(easy).toBeGreaterThanOrEqual(DAY);
    });

    it('S9.2-AC3 Mức cao hơn không cho ngày ôn sớm hơn: không đổi thẻ đầu vào', () => {
      const snapshot = structuredClone(REVIEWED_MANY_CARD);

      scheduleAll(REVIEWED_MANY_CARD, T_MANY);

      expect(REVIEWED_MANY_CARD).toEqual(snapshot);
    });
  });
});
