import { useId, type Ref } from 'react';

import { ReviewHomeLink } from './ReviewHomeLink';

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
  const messageId = useId();

  return (
    <section className="flex flex-col gap-md">
      <p
        ref={messageRef}
        id={messageId}
        role="status"
        aria-labelledby={messageId}
        tabIndex={-1}
        className="review-message"
      >
        {message}
      </p>
      <ReviewHomeLink className="btn btn-primary self-start" />
    </section>
  );
}
