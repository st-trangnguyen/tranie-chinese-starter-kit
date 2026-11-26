import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { ReviewAnswerFace } from '../components/ReviewAnswerFace';
import { ReviewQuestionFace } from '../components/ReviewQuestionFace';
import { useReviewSession } from '../hooks/useReviewSession';

/** Màn ôn tập (S9.2, design D9): một phiên ôn các thẻ đến hạn. */
const ReviewSessionContainer = () => {
  const { t } = useTranslation('review');
  const { view, revealAnswer } = useReviewSession();
  const questionRef = useRef<HTMLElement>(null);
  const answerRef = useRef<HTMLElement>(null);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-xl p-xl">
      <h1 className="review-title">{t('title')}</h1>
      {view.status === 'reviewing' && view.isAnswerShown && (
        <ReviewAnswerFace
          ref={answerRef}
          item={view.item}
          counter={view.counter}
        />
      )}
      {view.status === 'reviewing' && !view.isAnswerShown && (
        <ReviewQuestionFace
          ref={questionRef}
          item={view.item}
          counter={view.counter}
          onReveal={revealAnswer}
        />
      )}
    </main>
  );
};

export default ReviewSessionContainer;
