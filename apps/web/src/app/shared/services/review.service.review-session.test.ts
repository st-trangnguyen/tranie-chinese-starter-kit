import { describe, expect, it } from 'vitest';

import {
  DAY,
  MINUTE,
  lessonOf,
  newCard,
  openReviewService,
  reviewedCardDueAt,
  sessionOrderOf,
} from '@test/review-session.fixtures';
import { finishedSession } from '@test/srs-lesson.helpers';

import { SrsService } from './srs.service';

/** Thời điểm mở màn ôn tập: 2026-01-05T01:00:00.000Z. */
const NOW = Date.UTC(2026, 0, 5, 1, 0, 0);

/**
 * Bài đầu lộ trình (`l1` của `ROOT`) có "你好" → "谢谢" → "人": thứ tự lộ trình khác thứ tự hạn,
 * nên phiên chỉ đúng khi xếp theo hạn.
 */
const PATH_LESSON = lessonOf('l1', [
  { id: 'e1', kind: 'tone-choice', wordId: '你好' },
  { id: 'e2', kind: 'tone-choice', wordId: '谢谢' },
  { id: 'e3', kind: 'tone-choice', wordId: '人' },
]);

/** Bài đầu lộ trình chỉ có "你好": làm xong bài này tạo thẻ "你好" nghĩa và nghe. */
const HELLO_LESSON = lessonOf('l1', [
  { id: 'e1', kind: 'tone-choice', wordId: '你好' },
]);

describe('ReviewService Phần 3 — getReviewSession', () => {
  it('S9.2-AC1 Chỉ hỏi thẻ đến hạn, hạn sớm hơn hỏi trước', async () => {
    const { store, service } = openReviewService([PATH_LESSON]);
    const hello = reviewedCardDueAt('你好', 'meaning', 'good', NOW - DAY);
    const thanks = reviewedCardDueAt('谢谢', 'meaning', 'good', NOW - 3 * DAY);
    const person = reviewedCardDueAt('人', 'meaning', 'good', NOW + 2 * DAY);

    // Tiền điều kiện: cả ba thẻ đã chấm; "你好" tới hạn hôm qua, "谢谢" 3 ngày trước, "人" còn 2 ngày.
    expect([hello, thanks, person].map((card) => card.state)).not.toContain(
      'new',
    );
    expect(hello.due).toBe(NOW - DAY);
    expect(thanks.due).toBe(NOW - 3 * DAY);
    expect(person.due).toBe(NOW + 2 * DAY);

    await store.addNewCards([hello, person, thanks]);

    const session = await service.getReviewSession(NOW);

    expect(sessionOrderOf(session)).toEqual(['谢谢:meaning', '你好:meaning']);
  });

  it('S9.2-AC1 Thẻ mới được hỏi ngay', async () => {
    const { store, source, service } = openReviewService([HELLO_LESSON]);

    // Người học vừa làm xong bài có "你好" lúc NOW (thẻ tạo bằng use case thật của S9.1).
    await new SrsService(store, source).createCardsForFinishedLesson(
      HELLO_LESSON,
      finishedSession(['e1']),
      NOW,
    );
    // Tiền điều kiện: chỉ có thẻ "mới" của "你好", chưa ôn lần nào.
    const created = await store.getAllCards();
    expect(
      created.map((card) => `${card.wordId}:${card.facet}:${card.state}`),
    ).toEqual(
      expect.arrayContaining(['你好:meaning:new', '你好:listening:new']),
    );
    expect(created).toHaveLength(2);

    // Mở màn ôn tập ngay sau khi làm xong bài.
    const session = await service.getReviewSession(NOW);

    expect(sessionOrderOf(session)).toEqual(['你好:meaning', '你好:listening']);
  });

  it('S9.2-AC1 Thẻ của từ không có trong app không được hỏi', async () => {
    const { store, source, service } = openReviewService([HELLO_LESSON]);
    const hello = newCard('你好', 'meaning', NOW - DAY);
    // Thẻ "mới" của một từ không có trong nội dung app (đến từ file sao lưu).
    const stranger = newCard('龙', 'meaning', NOW - DAY);

    // Tiền điều kiện: "龙" không có trong danh sách từ của app.
    const words = await source.getWords();
    expect(words.map((word) => word.id)).not.toContain('龙');

    await store.addNewCards([stranger, hello]);

    const session = await service.getReviewSession(NOW);

    // Màn hiện "Thẻ 1 / 1" với thẻ "你好".
    expect(sessionOrderOf(session)).toEqual(['你好:meaning']);

    // Người học chấm thẻ "你好" rồi hết phiên.
    await service.reviewCard(hello, 'good', NOW);

    const after = await store.getAllCards();
    expect(after).toHaveLength(2);
    expect(after.find((card) => card.wordId === '龙')).toEqual(stranger);
    expect(after.find((card) => card.wordId === '你好')?.state).not.toBe('new');
  });

  it('S9.2-AC1 Thẻ đọc không được thì bỏ qua thẻ đó', async () => {
    const { db, store, service } = openReviewService([PATH_LESSON]);
    const hello = newCard('你好', 'meaning', NOW - DAY);
    const thanks = newCard('谢谢', 'meaning', NOW - DAY);
    // Thẻ "谢谢" đã lưu nhưng không đọc được: dòng trong DB thiếu `stability`.
    const brokenThanksRow = Object.fromEntries(
      Object.entries({ ...thanks, id: '谢谢:meaning' }).filter(
        ([field]) => field !== 'stability',
      ),
    );

    await store.addNewCards([hello]);
    await db.table('cards').put(brokenThanksRow);

    // Tiền điều kiện: dòng hỏng của "谢谢" thật sự nằm trong DB, cùng đến hạn với "你好".
    const rows = await db.cards.toArray();
    expect(rows.map((row) => row.id).sort()).toEqual([
      '你好:meaning',
      '谢谢:meaning',
    ]);
    expect(rows.find((row) => row.id === '谢谢:meaning')).not.toHaveProperty(
      'stability',
    );
    expect(thanks.due).toBe(hello.due);

    // Mở màn ôn tập: không lỗi, chỉ hỏi "你好" ("Thẻ 1 / 1").
    const session = await service.getReviewSession(NOW);

    expect(sessionOrderOf(session)).toEqual(['你好:meaning']);
  });

  it('S9.2-AC3 Chấm Dễ thì thẻ chưa đến hạn lại ngay', async () => {
    const { store, service } = openReviewService([HELLO_LESSON]);
    const hello = newCard('你好', 'meaning', NOW - DAY);
    await store.addNewCards([hello]);

    // Tiền điều kiện: thẻ "你好" chiều nghĩa ở trạng thái "mới" và đang được hỏi.
    expect(hello.state).toBe('new');
    expect(sessionOrderOf(await service.getReviewSession(NOW))).toEqual([
      '你好:meaning',
    ]);

    // Người học chấm "Dễ" lúc NOW, rời màn rồi mở lại màn ôn tập ngay.
    const graded = await service.reviewCard(hello, 'easy', NOW);
    expect(graded.due).toBeGreaterThan(NOW + MINUTE);

    expect(sessionOrderOf(await service.getReviewSession(NOW))).toBe(
      'none-due',
    );
    expect(
      sessionOrderOf(await service.getReviewSession(graded.due - MINUTE)),
    ).toBe('none-due');

    // Đồng hồ tới đúng thời điểm ôn tiếp theo đã tính: thẻ được hỏi lại.
    expect(sessionOrderOf(await service.getReviewSession(graded.due))).toEqual([
      '你好:meaning',
    ]);
  });

  it('S9.2-AC3 Chấm Quên thì thẻ quay lại sớm hơn chấm Dễ', async () => {
    const { store, service } = openReviewService([PATH_LESSON]);
    const hello = newCard('你好', 'meaning', NOW - DAY);
    const thanks = newCard('谢谢', 'meaning', NOW - DAY);
    await store.addNewCards([hello, thanks]);

    // Tiền điều kiện: hai thẻ "mới", cùng được hỏi trong một phiên.
    expect([hello.state, thanks.state]).toEqual(['new', 'new']);
    const session = await service.getReviewSession(NOW);
    expect(sessionOrderOf(session)).toEqual(
      expect.arrayContaining(['你好:meaning', '谢谢:meaning']),
    );

    // Trong cùng phiên: "Quên" cho "你好", "Dễ" cho "谢谢".
    await service.reviewCard(hello, 'again', NOW);
    await service.reviewCard(thanks, 'easy', NOW + MINUTE);

    // Đọc lại thẻ đã lưu.
    const saved = await store.getAllCards();
    const savedHello = saved.find((card) => card.wordId === '你好');
    const savedThanks = saved.find((card) => card.wordId === '谢谢');
    if (savedHello === undefined || savedThanks === undefined) {
      throw new Error('Thiếu thẻ "你好" hoặc "谢谢" sau khi chấm');
    }

    expect(savedHello.due).toBeLessThan(savedThanks.due);
    expect(savedHello.state).not.toBe('new');
    expect(savedThanks.state).not.toBe('new');
  });
});
