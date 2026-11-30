import type { ReviewCard, Word } from '@csk/shared';

/** Mức chấm của một thẻ ôn tập, đúng thứ tự nút: Quên, Khó, Được, Dễ. */
export const REVIEW_RATINGS = ['again', 'hard', 'good', 'easy'] as const;
export type ReviewRating = (typeof REVIEW_RATINGS)[number];

/** Một thẻ trong phiên ôn kèm từ của nó; `cardId = reviewCardId(wordId, facet)`. */
export interface ReviewItem {
  cardId: string;
  card: ReviewCard;
  word: Word;
}

/** Vị trí của từ trong lộ trình: bài đầu tiên chứa từ, rồi chỉ số từ trong bài đó. */
export interface WordPosition {
  lessonIndex: number;
  wordIndex: number;
}

export type ReviewSession =
  | { status: 'no-cards' }
  | { status: 'none-due' }
  | { status: 'ready'; items: readonly ReviewItem[] };

/** Bộ đếm "Thẻ x / y" của mặt hỏi: `position` tính từ 1, `total` là số thẻ của phiên. */
export interface ReviewCounter {
  position: number;
  total: number;
}
