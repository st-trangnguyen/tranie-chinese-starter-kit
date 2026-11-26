import { useTranslation } from 'react-i18next';

import { REVIEW_RATINGS, type ReviewRating } from '@shared/models/review.model';

interface ReviewRatingButtonsProps {
  onRate: (rating: ReviewRating) => void;
}

/** 4 nút chấm thẻ theo `REVIEW_RATINGS` (S9.2, design D9): "Quên", "Khó", "Được", "Dễ". */
export function ReviewRatingButtons({ onRate }: ReviewRatingButtonsProps) {
  const { t } = useTranslation('review');

  return (
    <div className="grid grid-cols-2 gap-sm md:grid-cols-4">
      {REVIEW_RATINGS.map((rating) => (
        <button
          key={rating}
          type="button"
          className="btn btn-secondary"
          onClick={() => onRate(rating)}
        >
          {t(`ratings.${rating}`)}
        </button>
      ))}
    </div>
  );
}
