import type { Exercise } from '@csk/shared';

/**
 * Id các từ của bài theo thứ tự câu: câu cặp âm lấy mọi `wordIds` theo thứ tự khai báo, câu khác
 * lấy `wordId` nếu có. Bỏ trùng, giữ lần xuất hiện đầu tiên.
 */
export function collectLessonWordIds(exercises: readonly Exercise[]): string[] {
  const wordIds = exercises.flatMap((exercise) => {
    if (exercise.kind === 'sound-pair') {
      return [...exercise.wordIds];
    }
    return exercise.wordId === undefined ? [] : [exercise.wordId];
  });
  return [...new Set(wordIds)];
}
