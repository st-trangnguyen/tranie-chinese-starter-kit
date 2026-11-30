import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type {
  ReviewCounter,
  ReviewItem,
  ReviewRating,
  ReviewSession,
} from '@shared/models/review.model';
import { ReviewService } from '@shared/services/review.service';

export type ReviewSessionView =
  | { status: 'loading' }
  | { status: 'load-error'; isRetrying: boolean; errorId: number }
  | { status: 'no-cards' }
  | { status: 'none-due' }
  | {
      status: 'reviewing';
      item: ReviewItem;
      counter: ReviewCounter;
      isAnswerShown: boolean;
      saveErrorId: number | null;
    }
  | { status: 'finished'; reviewedCount: number };

export type ReviewFocusTarget = 'question' | 'answer' | 'status' | 'retry';

export interface ReviewFocusRequest {
  target: ReviewFocusTarget;
  id: number;
}

export interface ReviewSessionState {
  view: ReviewSessionView;
  // Yêu cầu dời focus sau thao tác của người học (design D8); null = lần mở màn đầu, không dời focus.
  focusRequest: ReviewFocusRequest | null;
  revealAnswer: () => void;
  rate: (cardId: string, rating: ReviewRating) => void;
  retry: () => void;
}

interface LoadError {
  errorId: number;
  isRetrying: boolean;
}

/**
 * State của màn ôn tập (S9.2, design D8): nạp phiên một lần lúc mount và chốt danh sách thẻ;
 * nạp lỗi thì `load-error` và `retry` đọc lại.
 */
export const useReviewSession = (): ReviewSessionState => {
  const reviewService = useMemo(() => new ReviewService(), []);
  // null = đang nạp; sau khi nạp, danh sách thẻ của phiên được chốt trong `session`.
  const [session, setSession] = useState<ReviewSession | null>(null);
  const [position, setPosition] = useState(0);
  const [isAnswerShown, setIsAnswerShown] = useState(false);
  // Tăng mỗi lần lưu lỗi để thông báo render lại (design D8); null = không có lỗi.
  const [saveErrorId, setSaveErrorId] = useState<number | null>(null);
  // Nạp phiên lỗi (design D8); `errorId` tăng mỗi lần lỗi để thông báo render lại. null = không lỗi.
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  const [focusRequest, setFocusRequest] = useState<ReviewFocusRequest | null>(
    null,
  );
  const isMountedRef = useRef(false);
  const ratedCardIdRef = useRef<string | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;
    void reviewService.getReviewSession(Date.now()).then(
      (loaded) => {
        if (isActive) {
          setSession(loaded);
          setPosition(0);
        }
      },
      () => {
        if (isActive) {
          setLoadError({ errorId: 1, isRetrying: false });
        }
      },
    );
    return () => {
      isActive = false;
    };
  }, [reviewService]);

  const item =
    session?.status === 'ready' ? session.items[position] : undefined;
  const toView = (): ReviewSessionView => {
    if (loadError !== null) {
      return { status: 'load-error', ...loadError };
    }
    if (session === null) {
      return { status: 'loading' };
    }
    if (session.status !== 'ready') {
      return { status: session.status };
    }
    if (item === undefined) {
      // Danh sách chốt lúc mount: chấm hết là xong phiên, không đọc lại thẻ vừa đến hạn.
      return { status: 'finished', reviewedCount: position };
    }
    return {
      status: 'reviewing',
      item,
      counter: { position: position + 1, total: session.items.length },
      isAnswerShown,
      saveErrorId,
    };
  };
  const view = toView();

  const requestFocus = useCallback((target: ReviewFocusTarget) => {
    setFocusRequest((current) => ({ target, id: (current?.id ?? 0) + 1 }));
  }, []);

  const revealAnswer = useCallback(() => {
    setIsAnswerShown(true);
    requestFocus('answer');
  }, [requestFocus]);

  const rate = useCallback(
    (cardId: string, rating: ReviewRating) => {
      // Chặn bấm lặp: ref gán đồng bộ trước khi lưu, nên lần gọi thứ hai cùng thẻ bị bỏ qua.
      if (item?.cardId !== cardId || ratedCardIdRef.current === cardId) {
        return;
      }
      ratedCardIdRef.current = cardId;
      const hasNextCard =
        session?.status === 'ready' && position + 1 < session.items.length;
      void reviewService.reviewCard(item.card, rating, Date.now()).then(
        () => {
          if (isMountedRef.current) {
            setPosition((current) => current + 1);
            setIsAnswerShown(false);
            setSaveErrorId(null);
            requestFocus(hasNextCard ? 'question' : 'status');
          }
        },
        () => {
          // Lưu lỗi: ở lại thẻ, mở lại cho chấm lại; thẻ giữ object ban đầu, focus không đổi.
          ratedCardIdRef.current = null;
          if (isMountedRef.current) {
            setSaveErrorId((current) => (current ?? 0) + 1);
          }
        },
      );
    },
    [item, position, session, reviewService, requestFocus],
  );

  const retry = useCallback(() => {
    // Giữ `load-error` khi đang đọc lại: nút "Thử lại" không biến mất nên focus không rơi.
    setLoadError((current) => current && { ...current, isRetrying: true });
    void reviewService.getReviewSession(Date.now()).then(
      (loaded) => {
        if (isMountedRef.current) {
          setSession(loaded);
          setPosition(0);
          setIsAnswerShown(false);
          setLoadError(null);
          requestFocus(loaded.status === 'ready' ? 'question' : 'status');
        }
      },
      () => {
        if (isMountedRef.current) {
          setLoadError((current) => ({
            errorId: (current?.errorId ?? 0) + 1,
            isRetrying: false,
          }));
          requestFocus('retry');
        }
      },
    );
  }, [reviewService, requestFocus]);

  return { view, focusRequest, revealAnswer, rate, retry };
};
