import { screen, userEvent, waitFor } from '@test/render';
import { DAY, newCard, reviewedCardDueAt } from '@test/review-session.fixtures';
import {
  FakeAudio,
  mockReviewContentFetch,
  seedReviewCards,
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

describe('ReviewSessionContainer — trạng thái kết thúc', () => {
  it('S9.2-AC2 Hết thẻ của phiên: should show "Đã ôn xong 2 thẻ." with a "Về Trang chủ" link after rating both cards, and open /home when it is clicked', async () => {
    const user = userEvent.setup();
    await seedReviewCards([
      newCard('你好', 'meaning', CREATED_AT),
      newCard('谢谢', 'meaning', CREATED_AT),
    ]);

    const { router } = openRoute('/review-session');

    expect(await screen.findByText('Thẻ 1 / 2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hiện đáp án' }));
    await user.click(await screen.findByRole('button', { name: 'Được' }));

    expect(await screen.findByText('Thẻ 2 / 2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Hiện đáp án' }));
    await user.click(await screen.findByRole('button', { name: 'Được' }));

    expect(await screen.findByText('Đã ôn xong 2 thẻ.')).toBeInTheDocument();
    expect(screen.queryByText(/^Thẻ \d+ \/ \d+$/)).not.toBeInTheDocument();
    const homeLink = screen.getByRole('link', { name: 'Về Trang chủ' });

    await user.click(homeLink);

    await waitFor(() => expect(router.state.location.pathname).toBe('/home'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Trang chủ' }),
    ).toBeInTheDocument();
  });

  it('S9.2-AC1 Chưa có thẻ nào: should show the no-cards message with a "Về Trang chủ" link when the store has no review card', async () => {
    await seedReviewCards([]);

    openRoute('/review-session');

    expect(
      await screen.findByText(
        'Bạn chưa có thẻ ôn tập. Học xong một bài để có thẻ.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Về Trang chủ' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^Thẻ \d+ \/ \d+$/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Hiện đáp án' }),
    ).not.toBeInTheDocument();
  });

  it('S9.2-AC1 Chưa có thẻ nào: should show the no-cards message with a "Về Trang chủ" link when the only card belongs to a word missing from the content', async () => {
    await seedReviewCards([newCard('猫', 'meaning', CREATED_AT)]);

    openRoute('/review-session');

    expect(
      await screen.findByText(
        'Bạn chưa có thẻ ôn tập. Học xong một bài để có thẻ.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Về Trang chủ' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^Thẻ \d+ \/ \d+$/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Hiện đáp án' }),
    ).not.toBeInTheDocument();
  });
  it('S9.2-AC1 Không có thẻ đến hạn: should show "Không có thẻ nào cần ôn lúc này." with a "Về Trang chủ" link when every card is due at least 1 day from now', async () => {
    const now = Date.now();
    const hello = reviewedCardDueAt(
      '你好',
      'meaning',
      'good',
      now + DAY + 60_000,
    );
    const person = reviewedCardDueAt('人', 'meaning', 'good', now + 2 * DAY);

    // Tiền điều kiện: có thẻ, và thẻ nào cũng còn ≥ 1 ngày nữa mới tới hạn.
    expect(hello.due).toBeGreaterThanOrEqual(now + DAY);
    expect(person.due).toBeGreaterThanOrEqual(now + DAY);
    await seedReviewCards([hello, person]);

    openRoute('/review-session');

    expect(
      await screen.findByText('Không có thẻ nào cần ôn lúc này.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Về Trang chủ' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Bạn chưa có thẻ ôn tập. Học xong một bài để có thẻ.'),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/^Thẻ \d+ \/ \d+$/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Hiện đáp án' }),
    ).not.toBeInTheDocument();
  });
});
