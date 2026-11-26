import { useId, type Ref } from 'react';
import { useTranslation } from 'react-i18next';

import { ListenButton } from '@shared/components/ListenButton';
import type { ReviewCounter, ReviewItem } from '@shared/models/review.model';

import { ReviewCardCounter } from './ReviewCardCounter';

interface ReviewQuestionFaceProps {
  item: ReviewItem;
  counter: ReviewCounter;
  onReveal: () => void;
  ref?: Ref<HTMLElement>;
}

/**
 * Mặt hỏi của một thẻ ôn tập (S9.2, design D9): bộ đếm "Thẻ x / y", nội dung theo chiều của thẻ,
 * nút "Hiện đáp án". Không render pinyin hay nghĩa của mặt đáp án.
 */
export function ReviewQuestionFace({
  item,
  counter,
  onReveal,
  ref,
}: ReviewQuestionFaceProps) {
  const { t } = useTranslation('review');
  const counterId = useId();
  const promptId = useId();

  return (
    <section
      ref={ref}
      className="review-face flex flex-col items-center gap-lg p-lg"
      tabIndex={-1}
      aria-labelledby={`${counterId} ${promptId}`}
    >
      <ReviewCardCounter id={counterId} counter={counter} />
      <ReviewPrompt item={item} promptId={promptId} />
      <button type="button" className="btn btn-primary" onClick={onReveal}>
        {t('showAnswer')}
      </button>
    </section>
  );
}

interface ReviewPromptProps {
  item: ReviewItem;
  promptId: string;
}

/** Nội dung mặt hỏi theo chiều của thẻ: nghĩa → chữ, nghe → nút Nghe, viết → mọi nghĩa tiếng Việt. */
function ReviewPrompt({ item, promptId }: ReviewPromptProps) {
  if (item.card.facet === 'listening') {
    return (
      <div id={promptId}>
        <ListenButton audioPath={item.word.audio} />
      </div>
    );
  }
  if (item.card.facet === 'writing') {
    return (
      <ul id={promptId} className="flex flex-col items-center gap-sm">
        {item.word.vi.map((meaning) => (
          <li key={meaning} className="review-meaning">
            {meaning}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <p id={promptId} className="review-hanzi" lang="zh-CN">
      {item.word.hanzi}
    </p>
  );
}
