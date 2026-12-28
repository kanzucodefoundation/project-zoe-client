import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import LocationAccessDialog from './LocationAccessDialog';
import LocationRoles from './LocationRoles';
import type { RoleAssignment, User } from './types';

const { mockGet, mockPost, mockPut, mockDel, mockHandleError } = vi.hoisted(
  () => ({
    mockGet: vi.fn(),
    mockPost: vi.fn(),
    mockPut: vi.fn(),
    mockDel: vi.fn(),
    mockHandleError: vi.fn(),
  }),
);

vi.mock('../../../utils/ajax', () => ({
  get: mockGet,
  post: mockPost,
  put: mockPut,
  del: mockDel,
  handleError: mockHandleError,
  serverMessage: (
    err: { response?: { data?: { message?: string } } },
    fallback: string,
  ) => err?.response?.data?.message ?? fallback,
}));

vi.mock('react-toastify', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const financeRole = {
  id: 6,
  name: 'FOB Finance Admin',
  description: 'Reviews',
  permissions: ['VIEW_FINANCE', 'REVIEW_REQUISITION'],
};
const user = { id: '8', username: 'reviewer', roles: [] } as unknown as User;
const forbidden = { response: { status: 403, data: { message: 'Denied' } } };

let assignments: RoleAssignment[];

beforeEach(() => {
  vi.clearAllMocks();
  assignments = [];
  mockGet.mockImplementation((url: string, ok: (data: unknown) => void) => {
    if (url.includes('/role-assignments')) return ok(assignments);
    if (url.includes('/groups/combo'))
      return ok([{ id: 114, name: 'WH Bweyogerere' }]);
    return ok([financeRole]);
  });
});

const pick = (label: string, option: string) => {
  const input = screen.getByLabelText(label);
  fireEvent.mouseDown(input);
  fireEvent.click(screen.getByRole('option', { name: new RegExp(option) }));
};

describe('LocationAccessDialog', () => {
  const open = (canOpenFinance = true) =>
    render(
      <LocationAccessDialog
        user={user}
        canOpenFinance={canOpenFinance}
        onClose={vi.fn()}
      />,
    );

  it('assigns the chosen role at the chosen location', () => {
    open();
    pick('Role', 'FOB Finance Admin');
    pick('Location or group', 'WH Bweyogerere');
    fireEvent.click(screen.getByRole('button', { name: 'Give access' }));

    expect(mockPost).toHaveBeenCalledWith(
      expect.stringContaining('/api/role-assignments'),
      { userId: 8, roleId: 6, groupId: 114 },
      expect.any(Function),
      expect.any(Function),
    );
  });

  it('shows a refusal in the dialog instead of signing out', async () => {
    mockPost.mockImplementation((_u, _d, _ok, fail) => fail(forbidden));
    open();
    pick('Role', 'FOB Finance Admin');
    pick('Location or group', 'WH Bweyogerere');
    fireEvent.click(screen.getByRole('button', { name: 'Give access' }));

    await waitFor(() => expect(screen.getByText('Denied')).toBeInTheDocument());
    expect(mockHandleError).not.toHaveBeenCalled();
  });

  it('removes an existing assignment', () => {
    assignments = [
      { id: 21, userId: 8, roleId: 6, groupId: 114, role: financeRole },
    ];
    open();
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove FOB Finance Admin at WH Bweyogerere',
      }),
    );

    expect(mockDel.mock.calls[0][0]).toContain('/api/role-assignments/21');
  });

  it('warns when a finance role is held without access to the finance pages', () => {
    assignments = [
      { id: 21, userId: 8, roleId: 6, groupId: 114, role: financeRole },
    ];
    const { unmount } = open(false);
    expect(
      screen.getByText(/can't open the Finance pages/),
    ).toBeInTheDocument();
    unmount();

    open(true);
    expect(screen.queryByText(/can't open the Finance pages/)).toBeNull();
  });
});

describe('LocationRoles', () => {
  it('adds a permission to an existing role', () => {
    render(<LocationRoles />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Edit FOB Finance Admin' }),
    );
    pick('Permissions', 'Approve Requisition');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    const [url, payload] = mockPut.mock.calls[0];
    expect(url).toContain('/api/roles/6');
    expect([...payload.permissions].sort()).toEqual([
      'APPROVE_REQUISITION',
      'REVIEW_REQUISITION',
      'VIEW_FINANCE',
    ]);
  });

  it('shows a refusal when saving instead of signing out', async () => {
    mockPut.mockImplementation((_u, _d, _ok, fail) => fail(forbidden));
    render(<LocationRoles />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Edit FOB Finance Admin' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.getByText('Denied')).toBeInTheDocument());
    expect(mockHandleError).not.toHaveBeenCalled();
  });
});
