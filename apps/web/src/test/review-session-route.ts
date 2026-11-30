import { vi } from 'vitest';

import {
  DEFAULT_SETTINGS,
  type ReviewCard,
  type Settings,
  type Word,
} from '@csk/shared';

import { createDatabase } from '@core/helpers/db.helper';
import { DexieProgressStore } from '@core/services/progress-store.service';
import { mockContentFetch } from '@test/mocks/content-fetch';

/**
 * Setup cho test màn ôn tập (S9.2) mở qua route thật `/review-session`: lộ trình mẫu một bài chứa
 * "你好" → "谢谢" → "人", `words.json` có pinyin/nghĩa thật, thẻ nạp vào IndexedDB (fake-indexeddb)
 * bằng `DexieProgressStore.addNewCards`, `Audio` giả ở ranh giới.
 */

export const REVIEW_WORDS: readonly Word[] = [
  {
    id: '你好',
    hanzi: '你好',
    pinyin: 'nǐ hǎo',
    vi: ['xin chào'],
    viReviewed: true,
    hsk: 1,
    audio: 'audio/0000000000000001.mp3',
  },
  {
    id: '谢谢',
    hanzi: '谢谢',
    pinyin: 'xièxie',
    vi: ['cảm ơn', 'cảm ơn bạn'],
    viReviewed: true,
    hsk: 1,
    audio: 'audio/0000000000000002.mp3',
  },
  {
    id: '人',
    hanzi: '人',
    pinyin: 'rén',
    vi: ['người'],
    viReviewed: true,
    hsk: 1,
    audio: 'audio/0000000000000003.mp3',
  },
];

const REVIEW_CONTENT_ROOT = {
  contentVersion: '0123456789ab',
  stages: [
    {
      id: 'intro',
      title: 'Nhập môn',
      units: [{ id: 'intro-a', title: 'Chào hỏi', lessonIds: ['a'] }],
    },
  ],
};

const respondToReviewContent = (input: RequestInfo | URL): Response => {
  const url = String(input);
  if (url === '/content/content.json') {
    return Response.json(REVIEW_CONTENT_ROOT);
  }
  if (url === '/content/lessons/a.json') {
    return Response.json({
      id: 'a',
      type: 'lesson',
      title: 'Chào hỏi',
      exercises: REVIEW_WORDS.map((word, index) => ({
        id: `e${index + 1}`,
        kind: 'tone-choice',
        wordId: word.id,
      })),
    });
  }
  return new Response('', { status: 404 });
};

/** Gắn `fetch` giả phục vụ lộ trình mẫu và `words.json` = `REVIEW_WORDS`. */
export const mockReviewContentFetch = (): void => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(
    mockContentFetch(respondToReviewContent, { words: REVIEW_WORDS }),
  );
};

/** DB mặc định của app chỉ còn đúng các thẻ `cards` (nạp qua `addNewCards`). */
export const seedReviewCards = async (
  cards: readonly ReviewCard[],
): Promise<void> => {
  const db = createDatabase();
  await db.cards.clear();
  await new DexieProgressStore(db).addNewCards(cards);
  db.close();
};

/** Mọi thẻ đang lưu trong DB mặc định của app, đọc qua `DexieProgressStore.getAllCards` (phía test). */
export const readReviewCards = async (): Promise<ReviewCard[]> => {
  const db = createDatabase();
  const cards = await new DexieProgressStore(db).getAllCards();
  db.close();
  return cards;
};

/** Cài đặt của người học chỉ còn `DEFAULT_SETTINGS` ghi đè bởi `patch` (như `seedSettings` của test bài). */
export const seedReviewSettings = async (
  patch: Partial<Settings>,
): Promise<void> => {
  const db = createDatabase();
  await db.settings.clear();
  await new DexieProgressStore(db).saveSettings({
    ...DEFAULT_SETTINGS,
    ...patch,
  });
  db.close();
};

/** Audio giả ở ranh giới (như `ListenButton.test.tsx`): ghi lại lần phát và nguồn phát. */
export class FakeAudio extends EventTarget {
  src = '';
  currentTime = 0;
  playbackRate = 1;
  playCount = 0;
  /** Đặt giá trị để `play()` bị từ chối, giả lập audio không phát được. */
  playError: Error | null = null;

  play(): Promise<void> {
    this.playCount += 1;
    return this.playError ? Promise.reject(this.playError) : Promise.resolve();
  }

  pause(): void {
    // Không cần ghi nhận: test chỉ kiểm số lần phát và nguồn phát.
  }

  reset(): void {
    this.src = '';
    this.currentTime = 0;
    this.playbackRate = 1;
    this.playCount = 0;
    this.playError = null;
  }
}

/** `AudioService` giữ một element cho cả vòng đời module, nên trả đúng một `FakeAudio`. */
export const stubAudio = (fakeAudio: FakeAudio): void => {
  fakeAudio.reset();
  vi.stubGlobal('Audio', function FakeAudioConstructor() {
    return fakeAudio;
  });
};
