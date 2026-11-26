import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';

import { ROUTE_PATHS } from '@core/constants/app.constants';

interface ReviewHomeLinkProps {
  className: string;
}

/**
 * Liên kết "Về Trang chủ" ở trạng thái kết thúc của phiên ôn (S9.2, design D9). Trình bày như nút nên
 * bấm được bằng cả Enter (mặc định của `<a>`) và Space (chặn cuộn trang, điều hướng về Trang chủ).
 */
export function ReviewHomeLink({ className }: ReviewHomeLinkProps) {
  const { t } = useTranslation('review');
  const navigate = useNavigate();

  function handleKeyDown(event: KeyboardEvent<HTMLAnchorElement>) {
    if (event.key !== ' ') {
      return;
    }
    event.preventDefault();
    void navigate(ROUTE_PATHS.home);
  }

  return (
    <Link className={className} to={ROUTE_PATHS.home} onKeyDown={handleKeyDown}>
      {t('backHome')}
    </Link>
  );
}
