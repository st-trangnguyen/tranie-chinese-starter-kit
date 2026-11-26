import { createDatabase } from '@core/helpers/db.helper';
import { mockContentFetch } from '@test/mocks/content-fetch';
import { screen, userEvent, waitFor } from '@test/render';
import { openRoute } from '@test/stroke-order-route';
import { LESSON_TITLES, respondToContent, seedProgress } from './home.fixtures';

beforeEach(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(
    mockContentFetch(respondToContent),
  );
});

/** DB sạch về thẻ ôn tập: người học vừa xong onboarding, chưa có thẻ nào. */
const seedNoCards = async (): Promise<void> => {
  await seedProgress();
  const db = createDatabase();
  await db.cards.clear();
  expect(await db.cards.count()).toBe(0);
  db.close();
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('HomeContainer — nút "Ôn tập"', () => {
  it('S9.2-AC1 Mở màn ôn tập từ Trang chủ: should open /review-session showing the "Ôn tập" heading', async () => {
    await seedProgress(['l1', 'l2']);
    const user = userEvent.setup();

    const { router } = openRoute('/home');
    expect(await screen.findByText(LESSON_TITLES.l3)).toBeInTheDocument();

    await user.click(await screen.findByRole('link', { name: 'Ôn tập' }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/review-session'),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ôn tập' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { level: 1, name: 'Trang chủ' }),
    ).not.toBeInTheDocument();
  });

  it('S9.2-AC1 Nút Ôn tập hiện cả khi chưa có thẻ: should show "Ôn tập" beside "Vào học" and "Xem lộ trình" with no review cards', async () => {
    await seedNoCards();

    openRoute('/home');

    expect(await screen.findByText(LESSON_TITLES.l1)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ôn tập' })).toHaveAttribute(
      'href',
      '/review-session',
    );
    expect(screen.getByRole('link', { name: 'Vào học' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Xem lộ trình' })).toHaveAttribute(
      'href',
      '/learning-paths',
    );
  });

  it('S9.2-AC1 Nút Ôn tập hiện cả khi chưa có thẻ (nạp lộ trình lỗi): should still show "Ôn tập" and "Xem lộ trình" when the learning path fails to load', async () => {
    await seedNoCards();
    vi.mocked(globalThis.fetch).mockImplementation(
      mockContentFetch((input) =>
        String(input) === '/content/content.json'
          ? new Response('', { status: 500 })
          : respondToContent(input),
      ),
    );

    openRoute('/home');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Chưa tải được bài tiếp theo.',
    );
    expect(screen.getByRole('link', { name: 'Ôn tập' })).toHaveAttribute(
      'href',
      '/review-session',
    );
    expect(screen.getByRole('link', { name: 'Xem lộ trình' })).toHaveAttribute(
      'href',
      '/learning-paths',
    );
  });

  it('S9.2-AC1 Mở màn ôn tập từ Trang chủ bằng bàn phím: should reach "Ôn tập" by Tab after "Vào học" and before "Xem lộ trình", then open /review-session with Enter', async () => {
    await seedProgress(['l1', 'l2']);
    const user = userEvent.setup();
    const { router } = openRoute('/home');
    expect(await screen.findByText(LESSON_TITLES.l3)).toBeInTheDocument();
    const startLink = screen.getByRole('link', { name: 'Vào học' });
    const reviewLink = screen.getByRole('link', { name: 'Ôn tập' });
    const pathLink = screen.getByRole('link', { name: 'Xem lộ trình' });

    const focusedElements: Element[] = [];
    for (
      let step = 0;
      step < 10 && document.activeElement !== reviewLink;
      step += 1
    ) {
      await user.tab();
      if (document.activeElement !== null) {
        focusedElements.push(document.activeElement);
      }
    }

    expect(reviewLink).toHaveFocus();
    expect(focusedElements).toContain(startLink);
    expect(focusedElements).not.toContain(pathLink);
    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/review-session'),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ôn tập' }),
    ).toBeInTheDocument();
  });
});
