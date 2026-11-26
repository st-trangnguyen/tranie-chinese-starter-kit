import { describe, expect, it } from 'vitest';

import type { Word } from '@csk/shared';

import {
  DAY,
  MINUTE,
  lessonOf,
  newCard,
  positionsOf,
  reviewedCard,
  sessionOrderOf,
  wordOf,
  wordsByIdOf,
} from '@test/review-session.fixtures';

import { ReviewService } from './review.service';

/** Thời điểm cố định: 2026-01-05T01:00:00.000Z. */
const T0 = Date.UTC(2026, 0, 5, 1, 0, 0);

/** Lộ trình: "你好" → "谢谢" → "人" (D13). */
const PATH_WORDS = ['你好', '谢谢', '人'];

describe('ReviewService Phần 2 — thứ tự hỏi trong phiên', () => {
  const service = new ReviewService();

  it('S9.2-AC1 Thẻ đã chấm hỏi trước thẻ mới', () => {
    const reviewed = reviewedCard('人', 'meaning', 'good', T0);
    // Mở màn ôn tập một ngày sau lúc thẻ "人" tới hạn: thẻ tới hạn từ hôm qua.
    const now = reviewed.due + DAY;
    const created = newCard('你好', 'meaning', now - 3 * DAY);

    // Tiền điều kiện: thẻ "人" đã chấm, tới hạn hôm qua; thẻ "你好" còn "mới", tạo 3 ngày trước
    // (lúc tạo sớm hơn hạn của "人", và "你好" đứng trước "人" trong lộ trình).
    expect(reviewed.state).not.toBe('new');
    expect(reviewed.due).toBe(now - DAY);
    expect(created.state).toBe('new');
    expect(created.due).toBeLessThan(reviewed.due);

    const session = service.selectReviewSession(
      [created, reviewed],
      wordsByIdOf(PATH_WORDS),
      positionsOf(PATH_WORDS),
      now,
    );

    expect(sessionOrderOf(session)).toEqual(['人:meaning', '你好:meaning']);
  });

  it('S9.2-AC1 Thẻ cùng hạn xếp theo chiều rồi theo lộ trình', () => {
    // Vừa làm xong một bài có "你好" rồi "谢谢": mỗi từ có thẻ "mới" chiều nghĩa và nghe.
    // Thứ tự đọc từ store không theo chiều cũng không theo lộ trình.
    const cards = [
      newCard('谢谢', 'listening', T0),
      newCard('谢谢', 'meaning', T0),
      newCard('你好', 'listening', T0),
      newCard('你好', 'meaning', T0),
    ];

    const session = service.selectReviewSession(
      cards,
      wordsByIdOf(PATH_WORDS),
      positionsOf(PATH_WORDS),
      T0 + MINUTE,
    );

    expect(sessionOrderOf(session)).toEqual([
      '你好:meaning',
      '谢谢:meaning',
      '你好:listening',
      '谢谢:listening',
    ]);
  });

  it('S9.2-AC1 Thẻ mới tạo ở các lần khác nhau vẫn xếp theo chiều rồi theo lộ trình', () => {
    /** 08:00 giờ Việt Nam (UTC+7) của ngày T0. */
    const eightAm = T0;
    const cards = [
      newCard('谢谢', 'meaning', eightAm),
      newCard('你好', 'listening', eightAm + 5),
      // Tạo hôm sau, ví dụ nhập từ file sao lưu.
      newCard('你好', 'meaning', eightAm + DAY),
    ];

    // Tiền điều kiện: cả ba thẻ còn "mới", lúc tạo khác nhau.
    expect(cards.every((card) => card.state === 'new')).toBe(true);
    expect(new Set(cards.map((card) => card.due)).size).toBe(3);

    const session = service.selectReviewSession(
      cards,
      wordsByIdOf(PATH_WORDS),
      positionsOf(PATH_WORDS),
      eightAm + DAY + MINUTE,
    );

    expect(sessionOrderOf(session)).toEqual([
      '你好:meaning',
      '谢谢:meaning',
      '你好:listening',
    ]);
  });
});

describe('ReviewService Phần 2 — vị trí của từ trong lộ trình', () => {
  const service = new ReviewService();

  /** Bài A: câu 1 có "人", câu 2 có "你好". */
  const lessonA = lessonOf('A', [
    { id: 'e1', kind: 'tone-choice', wordId: '人' },
    { id: 'e2', kind: 'pinyin-type', wordId: '你好' },
  ]);
  /** Bài B: câu có "你好", rồi câu cặp âm "妈" / "马" (khai báo "妈" trước). */
  const lessonB = lessonOf('B', [
    { id: 'e1', kind: 'tone-choice', wordId: '你好' },
    { id: 'e2', kind: 'sound-pair', wordIds: ['妈', '马'], answerWordId: '马' },
  ]);
  const PATH = [lessonA, lessonB];

  it('S9.2-AC1 Vị trí của từ theo bài đầu tiên và câu đầu tiên chứa từ', () => {
    // Thứ tự đọc từ store ngược với lộ trình.
    const cards = ['马', '妈', '你好', '人'].map((wordId) =>
      newCard(wordId, 'meaning', T0),
    );
    expect(cards.every((card) => card.state === 'new')).toBe(true);

    const positions = service.buildWordPositions(PATH);
    const session = service.selectReviewSession(
      cards,
      wordsByIdOf(['你好', '人', '妈', '马']),
      positions,
      T0 + MINUTE,
    );

    expect(sessionOrderOf(session)).toEqual([
      '人:meaning',
      '你好:meaning',
      '妈:meaning',
      '马:meaning',
    ]);
    // "你好" lấy vị trí ở bài A (bài đầu tiên chứa từ), không phải bài B.
    expect(positions.get('你好')).toEqual({ lessonIndex: 0, wordIndex: 1 });
  });

  it('S9.2-AC1 Vị trí của từ theo bài đầu tiên và câu đầu tiên chứa từ: từ ngoài lộ trình đứng sau, so mã Unicode chữ Hán', () => {
    // "中" U+4E2D, "豈" U+F900, "𠀀" U+20000 (ngoài BMP): theo code point là 中 < 豈 < 𠀀; so
    // theo đơn vị UTF-16 thì "𠀀" (0xD840…) lại đứng trước "豈".
    const outside = ['𠀀', '豈', '中'];
    const cards = [...outside, '人'].map((wordId) =>
      newCard(wordId, 'meaning', T0),
    );

    const session = service.selectReviewSession(
      cards,
      wordsByIdOf([...outside, '人']),
      service.buildWordPositions(PATH),
      T0 + MINUTE,
    );

    expect(sessionOrderOf(session)).toEqual([
      '人:meaning',
      '中:meaning',
      '豈:meaning',
      '𠀀:meaning',
    ]);
  });

  it('S9.2-AC1 Vị trí của từ theo bài đầu tiên và câu đầu tiên chứa từ: hai từ ngoài lộ trình cùng chữ Hán xếp xác định theo mã thẻ', () => {
    // Hai từ khác id cùng chữ "中", đều ngoài lộ trình (ví dụ đến từ file sao lưu).
    const wordsById = new Map(
      ['zhong-b', 'zhong-a'].map((id): [string, Word] => [
        id,
        { ...wordOf(id), hanzi: '中' },
      ]),
    );
    const positions = service.buildWordPositions(PATH);
    const orderOf = (wordIds: readonly string[]): string[] | string =>
      sessionOrderOf(
        service.selectReviewSession(
          wordIds.map((wordId) => newCard(wordId, 'meaning', T0)),
          wordsById,
          positions,
          T0 + MINUTE,
        ),
      );

    const expected = ['zhong-a:meaning', 'zhong-b:meaning'];
    expect(orderOf(['zhong-b', 'zhong-a'])).toEqual(expected);
    expect(orderOf(['zhong-a', 'zhong-b'])).toEqual(expected);
  });
});
