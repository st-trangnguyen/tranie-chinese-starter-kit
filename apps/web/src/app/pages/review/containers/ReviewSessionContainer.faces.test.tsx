import type { CardFacet } from '@csk/shared';

import { screen, userEvent } from '@test/render';
import { newCard } from '@test/review-session.fixtures';
import {
  FakeAudio,
  mockReviewContentFetch,
  REVIEW_WORDS,
  seedReviewCards,
  seedReviewSettings,
  stubAudio,
} from '@test/review-session-route';
import { openRoute } from '@test/stroke-order-route';

const fakeAudio = new FakeAudio();
const CREATED_AT = Date.now() - 60_000;

beforeEach(() => {
  mockReviewContentFetch();
  stubAudio(fakeAudio);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('ReviewSessionContainer — mặt hỏi', () => {
  it('S9.2-AC1 Thẻ chiều nghĩa hiện chữ, giấu nghĩa: should show "你好" and "Hiện đáp án" but not "nǐ hǎo" or "xin chào"', async () => {
    await seedReviewCards([newCard('你好', 'meaning', CREATED_AT)]);

    openRoute('/review-session');

    expect(await screen.findByText('你好')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Hiện đáp án' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('nǐ hǎo')).not.toBeInTheDocument();
    expect(screen.queryByText('xin chào')).not.toBeInTheDocument();
  });

  it('S9.2-AC1 Thẻ chiều nghe chỉ có nút Nghe: should show only "Nghe" and "Hiện đáp án", hide hanzi/pinyin/meaning, play "你好" on click', async () => {
    const user = userEvent.setup();
    const nihao = REVIEW_WORDS.find((word) => word.id === '你好');
    await seedReviewCards([newCard('你好', 'listening', CREATED_AT)]);

    openRoute('/review-session');

    expect(
      await screen.findByRole('button', { name: 'Hiện đáp án' }),
    ).toBeInTheDocument();
    const listenButton = screen.getByRole('button', { name: 'Nghe' });
    expect(fakeAudio.playCount).toBe(0);
    expect(screen.queryByText('你好')).not.toBeInTheDocument();
    expect(screen.queryByText('nǐ hǎo')).not.toBeInTheDocument();
    expect(screen.queryByText('xin chào')).not.toBeInTheDocument();

    await user.click(listenButton);

    expect(fakeAudio.playCount).toBe(1);
    expect(fakeAudio.src).toBe(`/${nihao?.audio ?? ''}`);
  });

  it('S9.2-AC1 Thẻ chiều viết hiện nghĩa, giấu chữ: should show "người" and "Hiện đáp án" but not "人", "rén" or a writing pad', async () => {
    await seedReviewCards([newCard('人', 'writing', CREATED_AT)]);

    openRoute('/review-session');

    expect(
      await screen.findByRole('button', { name: 'Hiện đáp án' }),
    ).toBeInTheDocument();
    expect(screen.getByText('người')).toBeInTheDocument();
    expect(screen.queryByText('人')).not.toBeInTheDocument();
    expect(screen.queryByText('rén')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('figure', { name: /Khung viết/ }),
    ).not.toBeInTheDocument();
  });

  it('S9.2-AC1 Thẻ chiều viết hiện mọi nghĩa của từ: should show both "cảm ơn" and "cảm ơn bạn" but not "谢谢" or "xièxie"', async () => {
    await seedReviewCards([newCard('谢谢', 'writing', CREATED_AT)]);

    openRoute('/review-session');

    expect(
      await screen.findByRole('button', { name: 'Hiện đáp án' }),
    ).toBeInTheDocument();
    expect(screen.getByText('cảm ơn')).toBeInTheDocument();
    expect(screen.getByText('cảm ơn bạn')).toBeInTheDocument();
    expect(screen.queryByText('谢谢')).not.toBeInTheDocument();
    expect(screen.queryByText('xièxie')).not.toBeInTheDocument();
  });
});

describe('ReviewSessionContainer — mặt đáp án', () => {
  const FACETS: readonly CardFacet[] = ['meaning', 'listening', 'writing'];

  it.each(FACETS)(
    'S9.2-AC1 Hiện đáp án: should show "你好", "nǐ hǎo", "xin chào" and "Nghe" without playing audio, and hide "Hiện đáp án" when revealing a %s card',
    async (facet) => {
      const user = userEvent.setup();
      await seedReviewCards([newCard('你好', facet, CREATED_AT)]);

      openRoute('/review-session');

      await user.click(
        await screen.findByRole('button', { name: 'Hiện đáp án' }),
      );

      expect(await screen.findByText('nǐ hǎo')).toBeInTheDocument();
      expect(screen.getByText('你好')).toBeInTheDocument();
      expect(screen.getByText('xin chào')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Nghe' })).toBeInTheDocument();
      expect(fakeAudio.playCount).toBe(0);
      expect(
        screen.queryByRole('button', { name: 'Hiện đáp án' }),
      ).not.toBeInTheDocument();
      expect(screen.getByText('Thẻ 1 / 1')).toBeInTheDocument();
    },
  );

  it('S9.2-AC1 Hiện đáp án: should show "谢谢", "xièxie" and every meaning when revealing a meaning card with two meanings', async () => {
    const user = userEvent.setup();
    await seedReviewCards([newCard('谢谢', 'meaning', CREATED_AT)]);

    openRoute('/review-session');

    await user.click(
      await screen.findByRole('button', { name: 'Hiện đáp án' }),
    );

    expect(await screen.findByText('xièxie')).toBeInTheDocument();
    expect(screen.getByText('谢谢')).toBeInTheDocument();
    expect(screen.getByText('cảm ơn')).toBeInTheDocument();
    expect(screen.getByText('cảm ơn bạn')).toBeInTheDocument();
  });
});

describe('ReviewSessionContainer — công tắc "Hiện pinyin"', () => {
  afterEach(async () => {
    await seedReviewSettings({});
  });

  it('S9.2-AC1 Tắt Hiện pinyin không đổi màn ôn tập: should still show "nǐ hǎo" on the answer face of a meaning card when "Hiện pinyin" is off', async () => {
    const user = userEvent.setup();
    await seedReviewSettings({ isPinyinVisible: false });
    await seedReviewCards([newCard('你好', 'meaning', CREATED_AT)]);

    openRoute('/review-session');

    await user.click(
      await screen.findByRole('button', { name: 'Hiện đáp án' }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Đáp án' }),
    ).toBeInTheDocument();
    expect(screen.getByText('你好')).toBeInTheDocument();
    expect(screen.getByText('nǐ hǎo')).toBeInTheDocument();
  });
});

describe('ReviewSessionContainer — audio không phát được', () => {
  it('S9.2-AC1 Thẻ chiều nghe khi audio không phát được: should announce "Không phát được audio." on "Nghe" and still allow "Hiện đáp án" then "Khó" to reach "Thẻ 2 / 2"', async () => {
    const user = userEvent.setup();
    await seedReviewCards([
      newCard('你好', 'listening', CREATED_AT),
      newCard('人', 'listening', CREATED_AT),
    ]);
    fakeAudio.playError = new Error('NotAllowedError');

    openRoute('/review-session');

    expect(await screen.findByText('Thẻ 1 / 2')).toBeInTheDocument();
    const listenButton = screen.getByRole('button', { name: 'Nghe' });

    await user.click(listenButton);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Không phát được audio.',
    );
    expect(listenButton).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Hiện đáp án' }));
    await user.click(await screen.findByRole('button', { name: 'Khó' }));

    expect(await screen.findByText('Thẻ 2 / 2')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Hiện đáp án' }),
    ).toBeInTheDocument();
  });
});
