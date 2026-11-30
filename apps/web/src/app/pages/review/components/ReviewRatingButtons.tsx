import { useTranslation } from 'react-i18next';

import { REVIEW_RATINGS, type ReviewRating } from '@shared/models/review.model';

interface ReviewRatingButtonsProps {
  onRate: (rating: ReviewRating) => void;
  saveErrorId: number | null;
}

/**
 * 4 nút chấm thẻ theo `REVIEW_RATINGS` (S9.2, design D9): "Quên", "Khó", "Được", "Dễ".
 * Không `disabled` khi đang lưu (rơi focus); lỗi lưu hiện thông báo, `key` đổi để đọc lại mỗi lần lỗi.
 */
export function ReviewRatingButtons({
  onRate,
  saveErrorId,
}: ReviewRatingButtonsProps) {
  const { t } = useTranslation('review');

  return (
    <div className="flex flex-col gap-sm">
      {saveErrorId !== null && (
        <p role="alert" key={saveErrorId} className="review-error p-md">
          {t('saveError')}
        </p>
      )}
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
    </div>
  );
}
