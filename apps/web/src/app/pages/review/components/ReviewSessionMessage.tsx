import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { ROUTE_PATHS } from '@core/constants/app.constants';

interface ReviewSessionMessageProps {
  message: string;
  messageRef: Ref<HTMLParagraphElement>;
}

/**
 * Thông báo trạng thái của phiên ôn (S9.2, design D9): hết thẻ của phiên (`finished`),
 * chưa có thẻ nào (`no-cards`) hoặc không có thẻ đến hạn (`none-due`), kèm liên kết "Về Trang chủ".
 */
export function ReviewSessionMessage({
  message,
  messageRef,
}: ReviewSessionMessageProps) {
  const { t } = useTranslation('review');

  return (
    <section className="flex flex-col gap-md">
      <p
        ref={messageRef}
        role="status"
        tabIndex={-1}
        className="review-message"
      >
        {message}
      </p>
      <Link className="btn btn-primary self-start" to={ROUTE_PATHS.home}>
        {t('backHome')}
      </Link>
    </section>
  );
}
