import {
  CARD_FACETS,
  reviewCardId,
  type ContentRoot,
  type Lesson,
  type ReviewCard,
  type Word,
} from '@csk/shared';

import {
  contentSource,
  type ContentSource,
} from '@core/services/content-source.service';
import {
  progressStore,
  type ProgressStore,
} from '@core/services/progress-store.service';
import type {
  ReviewItem,
  ReviewRating,
  ReviewSession,
  WordPosition,
} from '@shared/models/review.model';
import { compareCodePoints } from '@shared/utils/code-point.utils';
import {
  fromFsrsCard,
  gradeOf,
  nextFsrsCard,
  toFsrsCard,
} from '@shared/utils/fsrs-card.utils';
import { listLessonIdsInOrder } from '@shared/utils/learning-path.utils';
import { collectLessonWordIds } from '@shared/utils/lesson-words.utils';

export class ReviewService {
  constructor(
    private readonly store: ProgressStore = progressStore,
    private readonly content: ContentSource = contentSource,
  ) {}

  // ── PHẦN 1 — TRUY CẬP DỮ LIỆU ─────────────────────────

  private readAllCards(): Promise<ReviewCard[]> {
    return this.store.getAllCards();
  }

  private writeCard(card: ReviewCard): Promise<void> {
    return this.store.saveCard(card);
  }

  private readContentRoot(): Promise<ContentRoot> {
    return this.content.getContentRoot();
  }

  private readLesson(lessonId: string): Promise<Lesson> {
    return this.content.getLesson(lessonId);
  }

  private readWords(): Promise<Word[]> {
    return this.content.getWords();
  }

  // ── PHẦN 2 — QUY TẮC NGHIỆP VỤ ───────────────────────

  // Rule: thẻ "mới" là thẻ chưa chấm lần nào.
  isNewCard(card: ReviewCard): boolean {
    return card.state === 'new';
  }

  // Rule: thẻ "mới" luôn đến hạn; thẻ đã chấm đến hạn khi `due <= now`.
  isCardDue(card: ReviewCard, now: number): boolean {
    return this.isNewCard(card) || card.due <= now;
  }

  // Rule: (S9.2-AC1) vị trí của từ trong lộ trình là `{ lessonIndex, wordIndex }` trong bài đầu
  // tiên chứa từ (`lessons` theo thứ tự lộ trình); từ của bài theo `collectLessonWordIds`.
  buildWordPositions(
    lessons: readonly Lesson[],
  ): ReadonlyMap<string, WordPosition> {
    const positions = new Map<string, WordPosition>();
    lessons.forEach((lesson, lessonIndex) => {
      collectLessonWordIds(lesson.exercises).forEach((wordId, wordIndex) => {
        if (!positions.has(wordId)) {
          positions.set(wordId, { lessonIndex, wordIndex });
        }
      });
    });
    return positions;
  }

  // Rule: (S9.2-AC1) từ đứng trước trong lộ trình thì trước: so bài rồi vị trí trong bài; từ
  // không có vị trí đứng sau, giữa chúng so `hanzi` theo mã Unicode từng code point.
  compareWordPositions(
    a: Word,
    b: Word,
    positions: ReadonlyMap<string, WordPosition>,
  ): number {
    const positionA = positions.get(a.id);
    const positionB = positions.get(b.id);
    if (positionA === undefined || positionB === undefined) {
      if (positionA !== undefined) {
        return -1;
      }
      if (positionB !== undefined) {
        return 1;
      }
      return compareCodePoints(a.hanzi, b.hanzi);
    }
    return (
      positionA.lessonIndex - positionB.lessonIndex ||
      positionA.wordIndex - positionB.wordIndex
    );
  }

  // Rule: (S9.2-AC1) Q1 thẻ đã chấm trước thẻ "mới"; Q2 hạn sớm trước, mọi thẻ "mới" coi như cùng
  // hạn (không đọc `due` của thẻ "mới"); Q3 theo thứ tự chiều trong `CARD_FACETS`; Q4 theo vị trí
  // của từ trong lộ trình. Bằng nhau hết thì so mã thẻ theo code point, chỉ để thứ tự xác định.
  compareSessionCards(
    a: ReviewItem,
    b: ReviewItem,
    positions: ReadonlyMap<string, WordPosition>,
  ): number {
    const isNewA = this.isNewCard(a.card);
    const isNewB = this.isNewCard(b.card);
    if (isNewA !== isNewB) {
      return isNewA ? 1 : -1;
    }
    if (!isNewA && a.card.due !== b.card.due) {
      return a.card.due - b.card.due;
    }
    if (a.card.facet !== b.card.facet) {
      return (
        CARD_FACETS.indexOf(a.card.facet) - CARD_FACETS.indexOf(b.card.facet)
      );
    }
    return (
      this.compareWordPositions(a.word, b.word, positions) ||
      compareCodePoints(a.cardId, b.cardId)
    );
  }

  // Rule: (S9.2-AC1) chỉ hỏi thẻ có từ trong app; phiên gồm các thẻ đó đến hạn lúc `now`, xếp
  // bằng `compareSessionCards`. (S9.2-AC1) không còn thẻ được hỏi (chưa có thẻ, hoặc chỉ có thẻ
  // của từ lạ) → `no-cards`. (S9.2-AC1, S9.2-AC3) còn thẻ được hỏi mà không thẻ nào đến hạn
  // → `none-due`.
  selectReviewSession(
    cards: readonly ReviewCard[],
    wordsById: ReadonlyMap<string, Word>,
    positions: ReadonlyMap<string, WordPosition>,
    now: number,
  ): ReviewSession {
    const askable = cards.flatMap((card): ReviewItem[] => {
      const word = wordsById.get(card.wordId);
      return word === undefined
        ? []
        : [{ cardId: reviewCardId(card.wordId, card.facet), card, word }];
    });
    if (askable.length === 0) {
      return { status: 'no-cards' };
    }
    const items = askable
      .filter((item) => this.isCardDue(item.card, now))
      .toSorted((a, b) => this.compareSessionCards(a, b, positions));
    if (items.length === 0) {
      return { status: 'none-due' };
    }
    return { status: 'ready', items };
  }

  // Rule: lịch ôn tiếp theo theo FSRS tham số mặc định, không ngẫu nhiên (cùng thẻ, cùng mức,
  // cùng thời điểm cho cùng kết quả). Trả thẻ mới, không đổi thẻ đầu vào.
  scheduleCard(
    card: ReviewCard,
    rating: ReviewRating,
    now: number,
  ): ReviewCard {
    const next = nextFsrsCard(toFsrsCard(card), gradeOf(rating), now);
    return fromFsrsCard(card.wordId, card.facet, next);
  }

  // ── PHẦN 3 — USE CASES ───────────────────────────────

  /**
   * Bài nạp lỗi chỉ bị bỏ khỏi vị trí của từ (như `getPathMap`); lỗi đọc thẻ, lộ trình hoặc danh
   * sách từ làm hỏng cả phiên.
   */
  async getReviewSession(now: number = Date.now()): Promise<ReviewSession> {
    let cards: ReviewCard[];
    let root: ContentRoot;
    let words: Word[];
    try {
      [cards, root, words] = await Promise.all([
        this.readAllCards(),
        this.readContentRoot(),
        this.readWords(),
      ]);
    } catch (error) {
      throw new Error('Không tải được thẻ ôn tập.', { cause: error });
    }
    const results = await Promise.allSettled(
      listLessonIdsInOrder(root.stages).map((lessonId) =>
        this.readLesson(lessonId),
      ),
    );
    const lessons = results.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : [],
    );
    return this.selectReviewSession(
      cards,
      new Map(words.map((word) => [word.id, word])),
      this.buildWordPositions(lessons),
      now,
    );
  }

  /** Chấm một thẻ rồi lưu lịch ôn mới; lưu lỗi thì thẻ trong store giữ nguyên. */
  async reviewCard(
    card: ReviewCard,
    rating: ReviewRating,
    now: number = Date.now(),
  ): Promise<ReviewCard> {
    const next = this.scheduleCard(card, rating, now);
    try {
      await this.writeCard(next);
    } catch (error) {
      throw new Error('Không lưu được kết quả ôn tập.', { cause: error });
    }
    return next;
  }
}
