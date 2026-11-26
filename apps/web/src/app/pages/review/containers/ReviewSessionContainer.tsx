import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { ROUTE_PATHS } from '@core/constants/app.constants';

import { ReviewAnswerFace } from '../components/ReviewAnswerFace';
import { ReviewQuestionFace } from '../components/ReviewQuestionFace';
import { ReviewRatingButtons } from '../components/ReviewRatingButtons';
import { ReviewSessionMessage } from '../components/ReviewSessionMessage';
import { useReviewSession } from '../hooks/useReviewSession';

/** Màn ôn tập (S9.2, design D9): một phiên ôn các thẻ đến hạn. */
const ReviewSessionContainer = () => {
  const { t } = useTranslation('review');
  const { view, revealAnswer, rate } = useReviewSession();
  const questionRef = useRef<HTMLElement>(null);
  const answerRef = useRef<HTMLElement>(null);
  const messageRef = useRef<HTMLParagraphElement>(null);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-xl p-xl">
      {view.status === 'reviewing' && (
        <Link to={ROUTE_PATHS.home} className="review-back-link self-start">
          {t('backHome')}
        </Link>
      )}
      <h1 className="review-title">{t('title')}</h1>
      {view.status === 'reviewing' && view.isAnswerShown && (
        <>
          <ReviewAnswerFace
            ref={answerRef}
            item={view.item}
            counter={view.counter}
          />
          <ReviewRatingButtons
            onRate={(rating) => rate(view.item.cardId, rating)}
          />
        </>
      )}
      {view.status === 'reviewing' && !view.isAnswerShown && (
        <ReviewQuestionFace
          ref={questionRef}
          item={view.item}
          counter={view.counter}
          onReveal={revealAnswer}
        />
      )}
      {view.status === 'finished' && (
        <ReviewSessionMessage
          messageRef={messageRef}
          message={t('finished', { count: view.reviewedCount })}
        />
      )}
      {view.status === 'no-cards' && (
        <ReviewSessionMessage messageRef={messageRef} message={t('noCards')} />
      )}
      {view.status === 'none-due' && (
        <ReviewSessionMessage messageRef={messageRef} message={t('noneDue')} />
      )}
    </main>
  );
};

export default ReviewSessionContainer;
