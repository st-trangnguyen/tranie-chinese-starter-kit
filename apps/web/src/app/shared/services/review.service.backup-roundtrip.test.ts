import { describe, expect, it } from 'vitest';

import type { ReviewCard } from '@csk/shared';

import type { ReviewRating } from '@shared/models/review.model';
import {
  createMachine,
  NOW,
  toBackupFileSource,
  type Machine,
} from '@test/backup-machine.helpers';
import { makeSource } from '@test/content-service.fixtures';
import { DAY, MINUTE, newCard } from '@test/review-session.fixtures';

import { ProgressService } from './progress.service';
import { ReviewService } from './review.service';

const SCENARIO =
  'S9.2-AC3 Thẻ nhập từ file sao lưu chấm ra cùng kết quả như máy gốc';

/** Thẻ "你好" chiều nghĩa đang lưu trên máy. */
const helloMeaningCardOn = async (machine: Machine): Promise<ReviewCard> => {
  const card = (await machine.store.getAllCards()).find(
    (item) => item.wordId === '你好' && item.facet === 'meaning',
  );
  if (card === undefined) {
    throw new Error('Máy không có thẻ 你好 chiều nghĩa.');
  }
  return card;
};

/** Chấm thẻ "你好" chiều nghĩa đang lưu trên máy bằng `rating` lúc `now` (use case thật). */
const rateHelloMeaning = async (
  machine: Machine,
  rating: ReviewRating,
  now: number,
): Promise<ReviewCard> =>
  new ReviewService(machine.store, makeSource()).reviewCard(
    await helloMeaningCardOn(machine),
    rating,
    now,
  );

describe('ReviewService Phần 3 — thẻ đi qua file sao lưu', () => {
  it(`${SCENARIO}: máy A chấm "Được", "Quên", "Được" rồi xuất; máy B nhập; cả hai chấm "Khó" cùng lúc → thẻ như nhau`, async () => {
    const machineA = createMachine();
    await new ProgressService(machineA.store).completeOnboarding(15);
    await machineA.store.addNewCards([newCard('你好', 'meaning', NOW)]);

    // Máy A chấm 3 lần ở các thời điểm khác nhau, mỗi lần đọc lại thẻ từ store.
    await rateHelloMeaning(machineA, 'good', NOW);
    await rateHelloMeaning(machineA, 'again', NOW + DAY);
    await rateHelloMeaning(machineA, 'good', NOW + DAY + 15 * MINUTE);
    const beforeExport = await helloMeaningCardOn(machineA);
    // Tiền điều kiện: thẻ đã ôn 3 lần, không còn "mới".
    expect(beforeExport.reps).toBe(3);
    expect(beforeExport.state).not.toBe('new');

    const exportedAt = NOW + 2 * DAY;
    await machineA.backup.exportProgress(exportedAt);
    const content = machineA.savedFiles[0]?.content ?? '';

    const machineB = createMachine();
    await new ProgressService(machineB.store).completeOnboarding(15);
    const inspection = await machineB.backup.inspectImportFile(
      toBackupFileSource(content),
    );
    expect(inspection.status).toBe('valid');
    if (inspection.status !== 'valid') {
      return;
    }
    await machineB.backup.importProgress(inspection.snapshot);

    const ratedAt = NOW + 5 * DAY;
    const onA = await rateHelloMeaning(machineA, 'hard', ratedAt);
    const onB = await rateHelloMeaning(machineB, 'hard', ratedAt);

    expect(onB).toEqual(onA);
    expect(await helloMeaningCardOn(machineB)).toEqual(
      await helloMeaningCardOn(machineA),
    );
  });
});
