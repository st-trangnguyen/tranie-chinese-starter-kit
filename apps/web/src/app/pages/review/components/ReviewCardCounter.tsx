import { useTranslation } from 'react-i18next';

import type { ReviewCounter } from '@shared/models/review.model';

interface ReviewCardCounterProps {
  counter: ReviewCounter;
  id?: string;
}

/** Bộ đếm "Thẻ x / y" dùng chung cho mặt hỏi và mặt đáp án (S9.2, design D9). */
export function ReviewCardCounter({ counter, id }: ReviewCardCounterProps) {
  const { t } = useTranslation('review');

  return (
    <p id={id} className="review-counter self-start">
      {t('counter', { position: counter.position, total: counter.total })}
    </p>
  );
}
