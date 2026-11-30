import type { CardFacet } from '@csk/shared';

import { screen, userEvent, waitFor } from '@test/render';
import { newCard } from '@test/review-session.fixtures';
import {
  FakeAudio,
  mockReviewContentFetch,
  readReviewCards,
  seedReviewCards,
  stubAudio,
} from '@test/review-session-route';
import { openRoute } from '@test/stroke-order-route';

const fakeAudio = new FakeAudio();
const CREATED_AT = Date.now() - 60_000;
const RATING_LABELS = ['Quên', 'Khó', 'Được', 'Dễ'] as const;

beforeEach(() => {
  mockReviewContentFetch();
  stubAudio(fakeAudio);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('ReviewSessionContainer — nút chấm', () => {
  const FACETS: readonly CardFacet[] = ['meaning', 'listening', 'writing'];

  it.each(FACETS)(
    'S9.2-AC2 Chưa hiện đáp án thì chưa chấm được: should show no "Quên", "Khó", "Được", "Dễ" button on the question face of a %s card',
    async (facet) => {
      await seedReviewCards([newCard('你好', facet, CREATED_AT)]);

      openRoute('/review-session');

      expect(
        await screen.findByRole('button', { name: 'Hiện đáp án' }),
      ).toBeInTheDocument();
      expect(screen.getByText('Thẻ 1 / 1')).toBeInTheDocument();
      for (const label of RATING_LABELS) {
        expect(
          screen.queryByRole('button', { name: label }),
        ).not.toBeInTheDocument();
      }
    },
  );

  it('S9.2-AC2 Hiện đáp án thì có 4 nút chấm: should show exactly 4 rating buttons "Quên", "Khó", "Được", "Dễ" in that order after "Hiện đáp án"', async () => {
    const user = userEvent.setup();
    await seedReviewCards([newCard('你好', 'meaning', CREATED_AT)]);

    openRoute('/review-session');

    await user.click(
      await screen.findByRole('button', { name: 'Hiện đáp án' }),
    );

    for (const label of RATING_LABELS) {
      expect(
        await screen.findByRole('button', { name: label }),
      ).toBeInTheDocument();
    }
    const ratingLabelsInDomOrder = screen
      .getAllByRole('button')
      .map((button) => button.textContent?.trim() ?? '')
      .filter((text) => RATING_LABELS.some((label) => label === text));
    expect(ratingLabelsInDomOrder).toEqual([...RATING_LABELS]);
  });

  it('S9.2-AC2 Chấm thì sang thẻ kế: should show the question face of "谢谢" at "Thẻ 2 / 2" and store "你好" as no longer new with a new due after rating "Được"', async () => {
    const user = userEvent.setup();
    const firstCard = newCard('你好', 'meaning', CREATED_AT);
    await seedReviewCards([firstCard, newCard('谢谢', 'meaning', CREATED_AT)]);

    openRoute('/review-session');

    expect(await screen.findByText('Thẻ 1 / 2')).toBeInTheDocument();
    expect(screen.getByText('你好')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hiện đáp án' }));
    const ratedAt = Date.now();
    await user.click(await screen.findByRole('button', { name: 'Được' }));

    expect(await screen.findByText('Thẻ 2 / 2')).toBeInTheDocument();
    expect(screen.getByText('谢谢')).toBeInTheDocument();
    expect(screen.queryByText('你好')).not.toBeInTheDocument();
    expect(screen.queryByText('xièxie')).not.toBeInTheDocument();
    expect(screen.queryByText('cảm ơn')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Hiện đáp án' }),
    ).toBeInTheDocument();
    for (const label of RATING_LABELS) {
      expect(
        screen.queryByRole('button', { name: label }),
      ).not.toBeInTheDocument();
    }

    const storedFirst = (await readReviewCards()).find(
      (card) => card.wordId === '你好' && card.facet === 'meaning',
    );
    expect(storedFirst?.state).not.toBe('new');
    expect(storedFirst?.due).not.toBe(firstCard.due);
    expect(storedFirst?.due).toBeGreaterThan(ratedAt);
  });
  it('S9.2-AC2 Bấm nút chấm hai lần thật nhanh chỉ chấm một lần: should show the question face of "谢谢" at "Thẻ 2 / 3" and keep "谢谢" new after double-clicking "Được" on "你好"', async () => {
    // `delay: null`: hai lần nhấp của dblClick không chờ macrotask xen giữa, nên lần nhấp hai tới
    // trước khi lần lưu đầu (fake-indexeddb chạy trên macrotask) xong — giống nhấp đúp thật nhanh.
    const user = userEvent.setup({ delay: null });
    await seedReviewCards([
      newCard('你好', 'meaning', CREATED_AT),
      newCard('谢谢', 'meaning', CREATED_AT),
      newCard('人', 'meaning', CREATED_AT),
    ]);

    openRoute('/review-session');

    expect(await screen.findByText('Thẻ 1 / 3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hiện đáp án' }));
    await user.dblClick(await screen.findByRole('button', { name: 'Được' }));

    expect(await screen.findByText('Thẻ 2 / 3')).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(screen.getByText('Thẻ 2 / 3')).toBeInTheDocument();
    expect(screen.queryByText('Thẻ 3 / 3')).not.toBeInTheDocument();
    expect(screen.getByText('谢谢')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Hiện đáp án' }),
    ).toBeInTheDocument();
    const storedSecond = (await readReviewCards()).find(
      (card) => card.wordId === '谢谢' && card.facet === 'meaning',
    );
    expect(storedSecond?.state).toBe('new');
  });

  it('S9.2-AC2 Rời màn giữa phiên bằng Về Trang chủ: should open /home without a confirm dialog and keep both cards unchanged when "Về Trang chủ" is reached by Tab and pressed with Enter on the question face of card 1 / 2', async () => {
    const user = userEvent.setup();
    await seedReviewCards([
      newCard('你好', 'meaning', CREATED_AT),
      newCard('谢谢', 'meaning', CREATED_AT),
    ]);
    const byKey = (card: { wordId: string; facet: string }): string =>
      `${card.wordId}:${card.facet}`;
    const cardsBefore = (await readReviewCards()).toSorted((a, b) =>
      byKey(a).localeCompare(byKey(b)),
    );

    const { router } = openRoute('/review-session');

    expect(await screen.findByText('Thẻ 1 / 2')).toBeInTheDocument();
    expect(screen.getByText('你好')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Hiện đáp án' }),
    ).toBeInTheDocument();
    const homeLink = screen.getByRole('link', { name: 'Về Trang chủ' });

    const MAX_TABS = 20;
    for (let i = 0; i < MAX_TABS && document.activeElement !== homeLink; i++) {
      await user.tab();
    }
    expect(homeLink).toHaveFocus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(router.state.location.pathname).toBe('/home'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Trang chủ' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    const cardsAfter = (await readReviewCards()).toSorted((a, b) =>
      byKey(a).localeCompare(byKey(b)),
    );
    expect(cardsAfter).toEqual(cardsBefore);
    expect(cardsAfter.map((card) => card.state)).toEqual(['new', 'new']);
  });

  it('S9.2-AC2 Thoát giữa phiên giữ các thẻ đã chấm: should show "Thẻ 1 / 2" without "你好" after rating "你好" "Dễ", pressing "Về Trang chủ" and opening "Ôn tập" again', async () => {
    const user = userEvent.setup();
    await seedReviewCards([
      newCard('你好', 'meaning', CREATED_AT),
      newCard('谢谢', 'meaning', CREATED_AT),
      newCard('人', 'meaning', CREATED_AT),
    ]);

    const { router } = openRoute('/review-session');

    expect(await screen.findByText('Thẻ 1 / 3')).toBeInTheDocument();
    expect(screen.getByText('你好')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hiện đáp án' }));
    await user.click(await screen.findByRole('button', { name: 'Dễ' }));
    expect(await screen.findByText('Thẻ 2 / 3')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Về Trang chủ' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/home'));
    await user.click(await screen.findByRole('link', { name: 'Ôn tập' }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/review-session'),
    );

    expect(await screen.findByText('Thẻ 1 / 2')).toBeInTheDocument();
    expect(screen.getByText('谢谢')).toBeInTheDocument();
    expect(screen.queryByText('你好')).not.toBeInTheDocument();
    expect(screen.queryByText('Thẻ 1 / 3')).not.toBeInTheDocument();
  });
});
