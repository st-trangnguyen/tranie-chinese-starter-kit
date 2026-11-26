import { useCallback, useEffect, useMemo, useState } from 'react';

import type { ReviewCounter, ReviewItem } from '@shared/models/review.model';
import { ReviewService } from '@shared/services/review.service';

export type ReviewSessionView =
  | { status: 'loading' }
  | {
      status: 'reviewing';
      item: ReviewItem;
      counter: ReviewCounter;
      isAnswerShown: boolean;
    };

export interface ReviewSessionState {
  view: ReviewSessionView;
  revealAnswer: () => void;
}

/** State của màn ôn tập (S9.2, design D8): nạp phiên một lần lúc mount và chốt danh sách thẻ. */
export const useReviewSession = (): ReviewSessionState => {
  const reviewService = useMemo(() => new ReviewService(), []);
  const [items, setItems] = useState<readonly ReviewItem[] | null>(null);
  const [position, setPosition] = useState(0);
  const [isAnswerShown, setIsAnswerShown] = useState(false);

  useEffect(() => {
    let isActive = true;
    void reviewService.getReviewSession(Date.now()).then((session) => {
      if (isActive && session.status === 'ready') {
        setItems(session.items);
        setPosition(0);
      }
    });
    return () => {
      isActive = false;
    };
  }, [reviewService]);

  const item = items?.[position];
  const view: ReviewSessionView =
    items !== null && item !== undefined
      ? {
          status: 'reviewing',
          item,
          counter: { position: position + 1, total: items.length },
          isAnswerShown,
        }
      : { status: 'loading' };

  const revealAnswer = useCallback(() => setIsAnswerShown(true), []);

  return { view, revealAnswer };
};
