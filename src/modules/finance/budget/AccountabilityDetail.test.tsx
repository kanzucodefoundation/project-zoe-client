import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AccountabilityDetail from './AccountabilityDetail';

const { mockGet, mockPost } = vi.hoisted(() => ({
  mockGet: vi.fn(),
  mockPost: vi.fn(),
}));

vi.mock('../../../utils/ajax', () => ({
  get: mockGet,
  post: mockPost,
  put: vi.fn(),
  del: vi.fn(),
}));

vi.mock('react-toastify', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const makeAcc = (reqStatus: string) => ({
  id: 5,
  requisitionId: 9,
  status: 'APPROVED',
  amountReceived: 1000,
  additionalFundsReceived: 0,
  closingBalance: 100,
  lineItems: [],
  requisition: { status: reqStatus, currency: 'UGX' },
});

let reqStatus = 'DISBURSED';

beforeEach(() => {
  reqStatus = 'DISBURSED';
  mockGet.mockReset();
  mockPost.mockReset();
  mockGet.mockImplementation((url: string, ok: (d: any) => void) => {
    if (url.endsWith('/balance')) return ok({});
    if (url.endsWith('/history')) return ok([]);
    ok(makeAcc(reqStatus));
  });
  mockPost.mockImplementation((_u: string, _b: any, ok: (d: any) => void) => {
    reqStatus = 'CLOSED'; // server closes the requisition
    ok(makeAcc('CLOSED'));
  });
});

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/finance/accountabilities/5']}>
      <Routes>
        <Route
          path="/finance/accountabilities/:id"
          element={<AccountabilityDetail />}
        />
      </Routes>
    </MemoryRouter>,
  );

describe('AccountabilityDetail – Close Accountability Cycle', () => {
  it('shows the close button for an APPROVED accountability on a DISBURSED requisition', async () => {
    renderPage();
    expect(
      await screen.findByText(/close accountability cycle/i),
    ).toBeInTheDocument();
  });

  it('hides the close button once the requisition is CLOSED', async () => {
    reqStatus = 'CLOSED';
    renderPage();
    await screen.findByText(/Accountability #5/);
    expect(
      screen.queryByText(/close accountability cycle/i),
    ).not.toBeInTheDocument();
  });

  it('removes the close button after a successful close', async () => {
    renderPage();
    fireEvent.click(
      await screen.findByText(/close accountability cycle/i),
    );
    const dialog = await screen.findByRole('dialog');
    const confirm = Array.from(dialog.querySelectorAll('button')).pop()!;
    fireEvent.click(confirm);
    await waitFor(() => expect(mockPost).toHaveBeenCalled());
    await waitFor(() =>
      expect(
        screen.queryByText(/close accountability cycle/i),
      ).not.toBeInTheDocument(),
    );
  });
});
