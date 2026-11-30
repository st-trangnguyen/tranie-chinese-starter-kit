import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { ROUTE_PATHS } from '@core/constants/app.constants';

/** Điểm vào màn ôn tập từ Trang chủ (S9.2, design D2). Luôn hiện, không phụ thuộc dữ liệu. */
export function ReviewEntryLink() {
  const { t } = useTranslation('home');

  return (
    <Link
      className="btn btn-secondary self-start"
      to={ROUTE_PATHS.reviewSession}
    >
      {t('reviewLink')}
    </Link>
  );
}
