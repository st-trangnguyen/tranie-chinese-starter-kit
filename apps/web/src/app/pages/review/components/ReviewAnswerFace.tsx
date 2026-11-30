import { useId, type Ref } from 'react';
import { useTranslation } from 'react-i18next';

import { ListenButton } from '@shared/components/ListenButton';
import type { ReviewCounter, ReviewItem } from '@shared/models/review.model';

import { ReviewCardCounter } from './ReviewCardCounter';

interface ReviewAnswerFaceProps {
  item: ReviewItem;
  counter: ReviewCounter;
  ref?: Ref<HTMLElement>;
}

/**
 * Mặt đáp án chung cho ba chiều (S9.2, design D9): bộ đếm, tiêu đề "Đáp án", chữ Hán, pinyin (luôn hiện,
 * không theo công tắc "Hiện pinyin"), mọi nghĩa và nút "Nghe" (không tự phát).
 */
export function ReviewAnswerFace({
  item,
  counter,
  ref,
}: ReviewAnswerFaceProps) {
  const { t } = useTranslation('review');
  const titleId = useId();
  const { word } = item;

  return (
    <section
      ref={ref}
      className="review-face flex flex-col items-center gap-lg p-lg"
      tabIndex={-1}
      aria-labelledby={titleId}
    >
      <ReviewCardCounter counter={counter} />
      <h2 id={titleId} className="review-answer-title">
        {t('answerTitle')}
      </h2>
      <p className="review-hanzi" lang="zh-CN">
        {word.hanzi}
      </p>
      <p className="pinyin review-pinyin" lang="zh-Latn-pinyin">
        {word.pinyin}
      </p>
      <ul className="flex flex-col items-center gap-sm">
        {word.vi.map((meaning) => (
          <li key={meaning} className="review-meaning">
            {meaning}
          </li>
        ))}
      </ul>
      <ListenButton audioPath={word.audio} />
    </section>
  );
}
