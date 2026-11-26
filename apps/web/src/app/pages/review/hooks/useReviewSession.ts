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
  | { status: 'no-cards' }
  | { status: 'none-due' }
  | {
      status: 'reviewing';
      item: ReviewItem;
      counter: ReviewCounter;
      isAnswerShown: boolean;
    }
  | { status: 'finished'; reviewedCount: number };

export interface ReviewSessionState {
  view: ReviewSessionView;
  revealAnswer: () => void;
  rate: (cardId: string, rating: ReviewRating) => void;
}

/** State của màn ôn tập (S9.2, design D8): nạp phiên một lần lúc mount và chốt danh sách thẻ. */
export const useReviewSession = (): ReviewSessionState => {
  const reviewService = useMemo(() => new ReviewService(), []);
  // null = đang nạp; sau khi nạp, danh sách thẻ của phiên được chốt trong `session`.
  const [session, setSession] = useState<ReviewSession | null>(null);
  const [position, setPosition] = useState(0);
  const [isAnswerShown, setIsAnswerShown] = useState(false);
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
    void reviewService.getReviewSession(Date.now()).then((loaded) => {
      if (isActive) {
        setSession(loaded);
        setPosition(0);
      }
    });
    return () => {
      isActive = false;
    };
  }, [reviewService]);

  const item =
    session?.status === 'ready' ? session.items[position] : undefined;
  const toView = (): ReviewSessionView => {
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
    };
  };
  const view = toView();

  const revealAnswer = useCallback(() => setIsAnswerShown(true), []);

  const rate = useCallback(
    (cardId: string, rating: ReviewRating) => {
      // Chặn bấm lặp: ref gán đồng bộ trước khi lưu, nên lần gọi thứ hai cùng thẻ bị bỏ qua.
      if (item?.cardId !== cardId || ratedCardIdRef.current === cardId) {
        return;
      }
      ratedCardIdRef.current = cardId;
      void reviewService.reviewCard(item.card, rating, Date.now()).then(() => {
        if (isMountedRef.current) {
          setPosition((current) => current + 1);
          setIsAnswerShown(false);
        }
      });
    },
    [item, reviewService],
  );

  return { view, revealAnswer, rate };
};
