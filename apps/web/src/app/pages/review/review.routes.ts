import { lazy } from 'react';

import type { PageRoute } from '@core/modules/custom-router-dom/router.interface';

const ReviewSessionContainer = lazy(
  () => import('./containers/ReviewSessionContainer'),
);

const reviewRoutes: PageRoute[] = [
  { path: 'review-session', element: ReviewSessionContainer },
];

export default reviewRoutes;
