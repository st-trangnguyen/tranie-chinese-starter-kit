import { DexieProgressStore } from '@core/services/progress-store.service';
import { ReviewService } from '@shared/services/review.service';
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
const LOAD_ERROR_MESSAGE = 'Không tải được thẻ ôn tập.';
const NONE_DUE_MESSAGE = 'Không có thẻ nào cần ôn lúc này.';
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

/** Lỗi đọc thẻ ở ranh giới IndexedDB `times` lần đầu; các lần sau đọc thật. */
const failCardReads = (times: number): void => {
  const spy = vi.spyOn(DexieProgressStore.prototype, 'getAllCards');
  for (let i = 0; i < times; i++) {
    spy.mockRejectedValueOnce(new Error('UnknownError'));
  }
};

/** Mở màn ôn tập đang lỗi tải, đặt focus vào "Thử lại" rồi nhấn Enter (chỉ bàn phím). */
const pressEnterOnRetry = async (
  user: ReturnType<typeof userEvent.setup>,
): Promise<HTMLElement> => {
  openRoute('/review-session');
  const firstAlert = await screen.findByRole('alert');
  expect(firstAlert).toHaveTextContent(LOAD_ERROR_MESSAGE);

  const retryButton = screen.getByRole('button', { name: 'Thử lại' });
  retryButton.focus();
  expect(retryButton).toHaveFocus();
  await user.keyboard('{Enter}');
  return firstAlert;
};

describe('ReviewSessionContainer — focus sau khi Thử lại', () => {
  it('S9.2-AC1 Focus sau khi Thử lại: should move focus to the question face of "谢谢" whose accessible name starts with "Thẻ 1 / 2" when Enter on "Thử lại" reads 2 due cards', async () => {
    const user = userEvent.setup();
    const now = Date.now();
    await seedReviewCards([
      reviewedCardDueAt('你好', 'meaning', 'good', now - DAY),
      reviewedCardDueAt('谢谢', 'meaning', 'good', now - 3 * DAY),
    ]);
    failCardReads(1);

    await pressEnterOnRetry(user);

    expect(await screen.findByText('Thẻ 1 / 2')).toBeInTheDocument();
    const questionFace = screen.getByRole('region', { name: /^Thẻ 1 \/ 2/ });
    expect(questionFace).toHaveTextContent('谢谢');
    expect(questionFace).toHaveAttribute('tabindex', '-1');
    await vi.waitFor(() => expect(document.activeElement).toBe(questionFace));
  });

  it('S9.2-AC1 Focus sau khi Thử lại: should keep focus on "Thử lại" and render the alert "Không tải được thẻ ôn tập." again as a new node when the retry fails again', async () => {
    const user = userEvent.setup();
    await seedReviewCards([
      reviewedCardDueAt('你好', 'meaning', 'good', Date.now() - DAY),
    ]);
    failCardReads(2);

    const firstAlert = await pressEnterOnRetry(user);

    // Thông báo phải là phần tử mới để trình đọc màn hình đọc lại sau lần thử này.
    await vi.waitFor(() =>
      expect(screen.getByRole('alert')).not.toBe(firstAlert),
    );
    expect(firstAlert).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(LOAD_ERROR_MESSAGE);
    expect(screen.queryByText(/^Thẻ \d+ \/ \d+$/)).not.toBeInTheDocument();
    await vi.waitFor(() =>
      expect(screen.getByRole('button', { name: 'Thử lại' })).toHaveFocus(),
    );
  });

  it('S9.2-AC1 Focus sau khi Thử lại: should move focus to the status message "Không có thẻ nào cần ôn lúc này." when Enter on "Thử lại" reads only cards not yet due', async () => {
    const user = userEvent.setup();
    await seedReviewCards([
      reviewedCardDueAt('你好', 'meaning', 'good', Date.now() + DAY),
    ]);
    failCardReads(1);

    await pressEnterOnRetry(user);

    const message = await screen.findByRole('status');
    expect(message).toHaveTextContent(NONE_DUE_MESSAGE);
    expect(
      screen.getByRole('link', { name: 'Về Trang chủ' }),
    ).toBeInTheDocument();
    expect(message).toHaveAttribute('tabindex', '-1');
    await vi.waitFor(() => expect(message).toHaveFocus());
  });
});

/** Đặt focus vào nút `name` rồi nhấn Enter (chỉ bàn phím). */
const pressEnterOn = async (
  user: ReturnType<typeof userEvent.setup>,
  name: string,
): Promise<void> => {
  const button = await screen.findByRole('button', { name });
  button.focus();
  expect(button).toHaveFocus();
  await user.keyboard('{Enter}');
};

describe('ReviewSessionContainer — focus khi đổi mặt thẻ', () => {
  it('S9.2-AC2 Focus không rơi khi đổi mặt thẻ: should move focus to the answer face named "Đáp án…" (not a rating button) when Enter on "Hiện đáp án"', async () => {
    const user = userEvent.setup();
    await seedReviewCards([
      newCard('你好', 'meaning', CREATED_AT),
      newCard('谢谢', 'meaning', CREATED_AT),
    ]);
    openRoute('/review-session');
    expect(await screen.findByText('Thẻ 1 / 2')).toBeInTheDocument();

    await pressEnterOn(user, 'Hiện đáp án');

    const answerFace = await screen.findByRole('region', { name: /^Đáp án/ });
    expect(answerFace).toHaveTextContent('你好');
    expect(answerFace).toHaveAttribute('tabindex', '-1');
    await vi.waitFor(() => expect(answerFace).toHaveFocus());
    for (const label of RATING_LABELS) {
      expect(screen.getByRole('button', { name: label })).not.toHaveFocus();
    }
  });

  it('S9.2-AC2 Focus không rơi khi đổi mặt thẻ: should move focus to the question face of "谢谢" whose accessible name starts with "Thẻ 2 / 2" after rating "Được" by keyboard', async () => {
    const user = userEvent.setup();
    await seedReviewCards([
      newCard('你好', 'meaning', CREATED_AT),
      newCard('谢谢', 'meaning', CREATED_AT),
    ]);
    openRoute('/review-session');
    expect(await screen.findByText('Thẻ 1 / 2')).toBeInTheDocument();

    await pressEnterOn(user, 'Hiện đáp án');
    await pressEnterOn(user, 'Được');

    expect(await screen.findByText('Thẻ 2 / 2')).toBeInTheDocument();
    const questionFace = screen.getByRole('region', { name: /^Thẻ 2 \/ 2/ });
    expect(questionFace).toHaveTextContent('谢谢');
    expect(questionFace).toHaveAttribute('tabindex', '-1');
    await vi.waitFor(() => expect(questionFace).toHaveFocus());
  });

  it('S9.2-AC2 Focus không rơi khi đổi mặt thẻ: should move focus to the status message "Đã ôn xong 1 thẻ." after rating the last card by keyboard', async () => {
    const user = userEvent.setup();
    await seedReviewCards([newCard('你好', 'meaning', CREATED_AT)]);
    openRoute('/review-session');
    expect(await screen.findByText('Thẻ 1 / 1')).toBeInTheDocument();

    await pressEnterOn(user, 'Hiện đáp án');
    await pressEnterOn(user, 'Được');

    const message = await screen.findByRole('status');
    expect(message).toHaveTextContent('Đã ôn xong 1 thẻ.');
    expect(message).toHaveAttribute('tabindex', '-1');
    await vi.waitFor(() => expect(message).toHaveFocus());
  });
});

/** Số lần Tab tối đa khi tìm một nút (trang ngắn; vượt = nút không nằm trong thứ tự Tab). */
const MAX_TABS = 30;

/** Chỉ nhấn Tab (không click, không `.focus()`) cho tới khi focus ở nút `name`. */
const tabToButton = async (
  user: ReturnType<typeof userEvent.setup>,
  name: string,
): Promise<HTMLElement> => {
  const button = await screen.findByRole('button', { name });
  for (let i = 0; i < MAX_TABS && document.activeElement !== button; i++) {
    await user.tab();
  }
  expect(button).toHaveFocus();
  return button;
};

describe('ReviewSessionContainer — chấm bằng bàn phím', () => {
  it('S9.2-AC2 Ôn một thẻ chỉ bằng bàn phím: should rate "你好" as "Khó" in the store and show "Thẻ 2 / 2" after Tab+Enter on "Hiện đáp án" then Tab+Space on "Khó"', async () => {
    const user = userEvent.setup();
    const firstCard = newCard('你好', 'meaning', CREATED_AT);
    await seedReviewCards([firstCard, newCard('谢谢', 'meaning', CREATED_AT)]);
    openRoute('/review-session');
    expect(await screen.findByText('Thẻ 1 / 2')).toBeInTheDocument();

    await tabToButton(user, 'Hiện đáp án');
    await user.keyboard('{Enter}');
    expect(
      await screen.findByRole('region', { name: /^Đáp án/ }),
    ).toBeInTheDocument();

    await tabToButton(user, 'Khó');
    await user.keyboard(' ');

    expect(await screen.findByText('Thẻ 2 / 2')).toBeInTheDocument();
    expect(screen.getByText('谢谢')).toBeInTheDocument();
    expect(screen.queryByText('你好')).not.toBeInTheDocument();

    const storedFirst = (await readReviewCards()).find(
      (card) => card.wordId === '你好' && card.facet === 'meaning',
    );
    expect(storedFirst?.state).not.toBe('new');
    expect(storedFirst?.lastReview).toBeDefined();
    // Cùng thẻ chấm "Khó" đúng lúc đó theo FSRS thật: phân biệt với "Quên", "Được", "Dễ".
    const expectedHard = new ReviewService().scheduleCard(
      firstCard,
      'hard',
      storedFirst?.lastReview ?? 0,
    );
    expect(storedFirst).toEqual(expectedHard);
  });
});
