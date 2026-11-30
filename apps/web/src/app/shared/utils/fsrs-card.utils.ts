import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type Grade,
} from 'ts-fsrs';

import type { CardFacet, CardState, ReviewCard } from '@csk/shared';

import type { ReviewRating } from '@shared/models/review.model';

/** Trạng thái số của `ts-fsrs` → chuỗi lưu trong `ReviewCard`. */
export const CARD_STATE_BY_FSRS_STATE: Record<State, CardState> = {
  [State.New]: 'new',
  [State.Learning]: 'learning',
  [State.Review]: 'review',
  [State.Relearning]: 'relearning',
};

/** Chuỗi trạng thái trong `ReviewCard` → trạng thái số của `ts-fsrs`. */
export const FSRS_STATE_BY_CARD_STATE: Record<CardState, State> = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};

/** Mức chấm của người học → `Grade` của `ts-fsrs`. */
const GRADE_BY_RATING: Record<ReviewRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

/** Bộ xếp lịch FSRS tham số mặc định, không ngẫu nhiên (cùng đầu vào cho cùng kết quả). */
export const REVIEW_SCHEDULER = fsrs(
  generatorParameters({ enable_fuzz: false }),
);

/** `Card` của `ts-fsrs` → `ReviewCard` (epoch ms, chuỗi trạng thái, camelCase). */
export const fromFsrsCard = (
  wordId: string,
  facet: CardFacet,
  card: Card,
): ReviewCard => ({
  wordId,
  facet,
  state: CARD_STATE_BY_FSRS_STATE[card.state],
  due: card.due.getTime(),
  stability: card.stability,
  difficulty: card.difficulty,
  // `ts-fsrs 6` không còn `elapsed_days` trên `Card`; giữ 0 như thẻ "mới" của S9.1.
  elapsedDays: 0,
  scheduledDays: card.scheduled_days,
  learningSteps: card.learning_steps,
  reps: card.reps,
  lapses: card.lapses,
  ...(card.last_review === undefined
    ? {}
    : { lastReview: card.last_review.getTime() }),
});

/** `ReviewCard` → `Card` của `ts-fsrs`; thẻ chưa ôn không có `last_review`. */
export const toFsrsCard = (card: ReviewCard): Card => ({
  due: new Date(card.due),
  stability: card.stability,
  difficulty: card.difficulty,
  scheduled_days: card.scheduledDays,
  learning_steps: card.learningSteps,
  reps: card.reps,
  lapses: card.lapses,
  state: FSRS_STATE_BY_CARD_STATE[card.state],
  last_review:
    card.lastReview === undefined ? undefined : new Date(card.lastReview),
});

/** Thẻ FSRS rỗng tạo lúc `now`. */
export const createEmptyFsrsCard = (now: number): Card =>
  createEmptyCard(new Date(now));

/** `ReviewRating` → `Grade` của `ts-fsrs`. */
export const gradeOf = (rating: ReviewRating): Grade => GRADE_BY_RATING[rating];

/** Trạng thái FSRS kế tiếp của thẻ khi chấm `grade` lúc `now`. */
export const nextFsrsCard = (card: Card, grade: Grade, now: number): Card =>
  REVIEW_SCHEDULER.next(card, new Date(now), grade).card;
