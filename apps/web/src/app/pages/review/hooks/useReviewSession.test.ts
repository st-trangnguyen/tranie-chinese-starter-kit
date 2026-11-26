import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { newCard } from '@test/review-session.fixtures';
import {
  mockReviewContentFetch,
  readReviewCards,
  seedReviewCards,
} from '@test/review-session-route';

import { type ReviewSessionView, useReviewSession } from './useReviewSession';

const CREATED_AT = Date.now() - 60_000;

/** Chờ mọi lần ghi IndexedDB (fake-indexeddb chạy trên macrotask) và cập nhật state còn treo xong. */
const settlePendingWork = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 100));
  });
};

beforeEach(() => {
  mockReviewContentFetch();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Thẻ đang hỏi (từ + bộ đếm) của view, hoặc lỗi nếu view không ở mặt hỏi. */
const reviewingViewOf = (
  view: ReviewSessionView,
): Extract<ReviewSessionView, { status: 'reviewing' }> => {
  if (view.status !== 'reviewing') {
    throw new Error(`Phiên ôn tập không ở trạng thái hỏi thẻ: ${view.status}`);
  }
  return view;
};

describe('useReviewSession', () => {
  it('S9.2-AC2 Bấm nút chấm hai lần thật nhanh chỉ chấm một lần: should move to card 2 of 3 and keep card 2 new when rate is called twice for card 1 before the first save finishes', async () => {
    await seedReviewCards([
      newCard('你好', 'meaning', CREATED_AT),
      newCard('谢谢', 'meaning', CREATED_AT),
      newCard('人', 'meaning', CREATED_AT),
    ]);

    const { result } = renderHook(() => useReviewSession());

    await waitFor(() => expect(result.current.view.status).toBe('reviewing'));
    const firstView = result.current.view;
    if (firstView.status !== 'reviewing') {
      throw new Error('Phiên ôn tập chưa sẵn sàng');
    }
    expect(firstView.counter).toEqual({ position: 1, total: 3 });
    expect(firstView.item.word.id).toBe('你好');

    act(() => {
      result.current.revealAnswer();
    });
    const { rate } = result.current;
    act(() => {
      rate(firstView.item.cardId, 'good');
      rate(firstView.item.cardId, 'good');
    });

    await waitFor(() => {
      const view = result.current.view;
      expect(view.status === 'reviewing' && view.counter.position > 1).toBe(
        true,
      );
    });
    await settlePendingWork();

    const view = result.current.view;
    expect(view.status).toBe('reviewing');
    if (view.status !== 'reviewing') {
      return;
    }
    expect(view.counter).toEqual({ position: 2, total: 3 });
    expect(view.item.word.id).toBe('谢谢');
    expect(view.isAnswerShown).toBe(false);

    const storedSecond = (await readReviewCards()).find(
      (card) => card.wordId === '谢谢' && card.facet === 'meaning',
    );
    expect(storedSecond?.state).toBe('new');
  });

  it('S9.2-AC1 Danh sách chốt lúc mở màn: should finish after card 2 without asking card 1 again even when card 1 becomes due mid-session, and ask card 1 on the next mount', async () => {
    // Chỉ giả Date: fake-indexeddb chạy trên setTimeout/setImmediate thật.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(CREATED_AT + 60_000);
    await seedReviewCards([
      newCard('你好', 'meaning', CREATED_AT),
      newCard('谢谢', 'meaning', CREATED_AT),
    ]);

    const views: ReviewSessionView[] = [];
    const { result, unmount } = renderHook(() => {
      const state = useReviewSession();
      views.push(state.view);
      return state;
    });

    await waitFor(() => expect(result.current.view.status).toBe('reviewing'));
    const firstView = reviewingViewOf(result.current.view);
    expect(firstView.counter).toEqual({ position: 1, total: 2 });
    expect(firstView.item.word.id).toBe('你好');

    act(() => {
      result.current.revealAnswer();
    });
    act(() => {
      result.current.rate(firstView.item.cardId, 'again');
    });
    await waitFor(() =>
      expect(reviewingViewOf(result.current.view).counter.position).toBe(2),
    );
    await settlePendingWork();
    const secondView = reviewingViewOf(result.current.view);
    expect(secondView.item.word.id).toBe('谢谢');

    // Tua đồng hồ qua thời điểm ôn tiếp theo vừa tính cho "你好" nghĩa (đọc từ phía test).
    const forgotten = (await readReviewCards()).find(
      (card) => card.wordId === '你好' && card.facet === 'meaning',
    );
    if (forgotten === undefined) {
      throw new Error('Không thấy thẻ "你好" nghĩa trong DB');
    }
    expect(forgotten.state).not.toBe('new');
    vi.setSystemTime(forgotten.due + 1_000);

    const viewCountBeforeSecondRating = views.length;
    act(() => {
      result.current.revealAnswer();
    });
    act(() => {
      result.current.rate(secondView.item.cardId, 'good');
    });

    await waitFor(() => expect(result.current.view.status).toBe('finished'));
    await settlePendingWork();
    expect(result.current.view).toEqual({
      status: 'finished',
      reviewedCount: 2,
    });
    const viewsAfterSecondRating = views.slice(viewCountBeforeSecondRating);
    expect(
      viewsAfterSecondRating.some(
        (view) => view.status === 'reviewing' && view.item.word.id === '你好',
      ),
    ).toBe(false);
    expect(
      viewsAfterSecondRating.every(
        (view) => view.status !== 'reviewing' || view.counter.total === 2,
      ),
    ).toBe(true);

    unmount();

    const { result: reopened } = renderHook(() => useReviewSession());
    await waitFor(() => expect(reopened.current.view.status).toBe('reviewing'));
    const reopenedView = reviewingViewOf(reopened.current.view);
    expect(reopenedView.item.word.id).toBe('你好');
    expect(reopenedView.counter).toEqual({ position: 1, total: 1 });
  });
});
