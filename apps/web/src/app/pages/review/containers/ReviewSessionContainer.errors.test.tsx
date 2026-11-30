import { DexieProgressStore } from '@core/services/progress-store.service';
import { screen, userEvent } from '@test/render';
import { DAY, newCard, reviewedCardDueAt } from '@test/review-session.fixtures';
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
const SAVE_ERROR_MESSAGE = 'Không lưu được kết quả. Hãy chấm lại.';
const LOAD_ERROR_MESSAGE = 'Không tải được thẻ ôn tập.';

beforeEach(() => {
  mockReviewContentFetch();
  stubAudio(fakeAudio);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Ghi thẻ lỗi `times` lần đầu (ranh giới IndexedDB), các lần sau ghi thật. */
const failCardSaves = (times: number): void => {
  const spy = vi.spyOn(DexieProgressStore.prototype, 'saveCard');
  for (let i = 0; i < times; i++) {
    spy.mockRejectedValueOnce(new Error('QuotaExceededError'));
  }
};

const readStoredCard = async (wordId: string) =>
  (await readReviewCards()).find(
    (card) => card.wordId === wordId && card.facet === 'meaning',
  );

describe('ReviewSessionContainer — lưu lỗi', () => {
  it('S9.2-AC2 Lưu lỗi thì ở lại thẻ: should stay on "你好" with an alert "Không lưu được kết quả. Hãy chấm lại.", 4 rating buttons, focus on "Được" and the card still new, then move to "谢谢" when "Được" saves on the second try', async () => {
    const user = userEvent.setup();
    const firstCard = newCard('你好', 'meaning', CREATED_AT);
    await seedReviewCards([firstCard, newCard('谢谢', 'meaning', CREATED_AT)]);
    failCardSaves(1);

    openRoute('/review-session');

    expect(await screen.findByText('Thẻ 1 / 2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hiện đáp án' }));
    await user.click(await screen.findByRole('button', { name: 'Được' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      SAVE_ERROR_MESSAGE,
    );
    expect(screen.getByText('Thẻ 1 / 2')).toBeInTheDocument();
    expect(screen.getByText('你好')).toBeInTheDocument();
    for (const label of RATING_LABELS) {
      const button = screen.getByRole('button', { name: label });
      expect(button).toBeEnabled();
    }
    expect(screen.getByRole('button', { name: 'Được' })).toHaveFocus();
    const storedAfterError = await readStoredCard('你好');
    expect(storedAfterError?.state).toBe('new');
    expect(storedAfterError?.due).toBe(firstCard.due);

    await user.click(screen.getByRole('button', { name: 'Được' }));

    expect(await screen.findByText('Thẻ 2 / 2')).toBeInTheDocument();
    expect(screen.getByText('谢谢')).toBeInTheDocument();
    expect(screen.queryByText('你好')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect((await readStoredCard('你好'))?.state).not.toBe('new');
  });

  it('S9.2-AC2 Lưu lỗi thì ở lại thẻ: should render the alert again as a new node with focus on "Khó" and keep "你好" new when saving fails a second time', async () => {
    const user = userEvent.setup();
    await seedReviewCards([
      newCard('你好', 'meaning', CREATED_AT),
      newCard('谢谢', 'meaning', CREATED_AT),
    ]);
    failCardSaves(2);

    openRoute('/review-session');

    expect(await screen.findByText('Thẻ 1 / 2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hiện đáp án' }));
    await user.click(await screen.findByRole('button', { name: 'Được' }));
    const firstAlert = await screen.findByRole('alert');
    expect(firstAlert).toHaveTextContent(SAVE_ERROR_MESSAGE);

    await user.click(screen.getByRole('button', { name: 'Khó' }));

    // Thông báo phải là phần tử mới để trình đọc màn hình đọc lại ở lần lỗi này.
    await vi.waitFor(() =>
      expect(screen.getByRole('alert')).not.toBe(firstAlert),
    );
    expect(firstAlert).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(SAVE_ERROR_MESSAGE);
    expect(screen.getByText('Thẻ 1 / 2')).toBeInTheDocument();
    expect(screen.getByText('你好')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Khó' })).toHaveFocus();
    expect((await readStoredCard('你好'))?.state).toBe('new');
  });
});

describe('ReviewSessionContainer — tải thẻ lỗi', () => {
  it('S9.2-AC1 Không tải được thẻ: should show the alert "Không tải được thẻ ôn tập." with "Thử lại" and "Về Trang chủ", then show "谢谢" (the earliest due card) as "Thẻ 1 / 2" after "Thử lại" reads the cards', async () => {
    const user = userEvent.setup();
    const now = Date.now();
    await seedReviewCards([
      reviewedCardDueAt('你好', 'meaning', 'good', now - DAY),
      reviewedCardDueAt('谢谢', 'meaning', 'good', now - 3 * DAY),
    ]);
    // Lỗi đọc thẻ ở ranh giới IndexedDB, chỉ lần đầu; lần sau đọc thật.
    vi.spyOn(DexieProgressStore.prototype, 'getAllCards').mockRejectedValueOnce(
      new Error('UnknownError'),
    );

    openRoute('/review-session');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      LOAD_ERROR_MESSAGE,
    );
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Về Trang chủ' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^Thẻ \d+ \/ \d+$/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Thử lại' }));

    expect(await screen.findByText('Thẻ 1 / 2')).toBeInTheDocument();
    expect(screen.getByText('谢谢')).toBeInTheDocument();
    expect(screen.queryByText('你好')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Hiện đáp án' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(LOAD_ERROR_MESSAGE)).not.toBeInTheDocument();
  });
});
