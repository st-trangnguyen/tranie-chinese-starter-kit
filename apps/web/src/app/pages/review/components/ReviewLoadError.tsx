import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { ROUTE_PATHS } from '@core/constants/app.constants';

interface ReviewLoadErrorProps {
  onRetry: () => void;
  isRetrying: boolean;
  messageRef: Ref<HTMLParagraphElement>;
  retryRef: Ref<HTMLButtonElement>;
}

/**
 * Lỗi nạp phiên ôn (S9.2, design D9): thông báo `role="alert"`, nút "Thử lại", liên kết "Về Trang chủ".
 * Nút "Thử lại" không `disabled` khi đang đọc lại (rơi focus); container đổi `key` để alert render lại.
 */
export function ReviewLoadError({
  onRetry,
  isRetrying,
  messageRef,
  retryRef,
}: ReviewLoadErrorProps) {
  const { t } = useTranslation('review');

  return (
    <section className="flex flex-col gap-md">
      <p
        ref={messageRef}
        role="alert"
        tabIndex={-1}
        className="review-error p-md"
      >
        {t('loadError')}
      </p>
      <div className="flex flex-wrap gap-sm">
        <button
          ref={retryRef}
          type="button"
          className="btn btn-primary"
          aria-busy={isRetrying}
          onClick={onRetry}
        >
          {t('retry')}
        </button>
        <Link className="btn btn-secondary" to={ROUTE_PATHS.home}>
          {t('backHome')}
        </Link>
      </div>
    </section>
  );
}
