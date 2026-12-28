import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Edit as EditIcon,
  Send as SubmitIcon,
  CheckCircle as ApproveIcon,
  RateReview as ReviewIcon,
  Cancel as RejectIcon,
  Undo as ReturnIcon,
  Lock as CloseIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { get, post } from '../../../utils/ajax';
import { remoteRoutes, localRoutes, appPermissions } from '../../../data/constants';
import { hasAnyCapability } from '../../../utils/permissions';
import type { RootState } from '../../../data/store';

type BudgetStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'CLOSED';

interface AllocationBucket {
  label: string;
  amount: number;
  percentage: number;
}

interface AllocationSummary {
  operationalIncome: number;
  buckets: AllocationBucket[];
}

interface HistoryEntry {
  id: number;
  action: string;
  level: number;
  performedByName: string;
  notes?: string;
  createdAt: string;
}

interface LineItem {
  id: number;
  accountCode: string;
  accountName: string | null;
  description: string;
  unitType: string;
  quantity?: number;
  unitCost?: number;
  budgetedAmount: number;
  previousYearExpenditure?: number | null;
  assumptions?: string;
  expectedMonth?: number;
  sortOrder: number;
}

interface BudgetSection {
  lineItems: LineItem[];
  subtotal: number;
}

interface Budget {
  id: number;
  groupId: number;
  groupName: string | null;
  fiscalYear: number;
  fiscalYearStartMonth: number;
  currency: string;
  status: BudgetStatus;
  income: BudgetSection;
  expenditure: {
    operational: BudgetSection;
    capitalExpenditure: BudgetSection;
    total: number;
  };
  net: number;
}

const STATUS_COLORS: Record<BudgetStatus, 'default' | 'warning' | 'info' | 'success' | 'error'> = {
  DRAFT: 'default',
  SUBMITTED: 'warning',
  APPROVED: 'success',
  CLOSED: 'error',
};

const MONTH_NAMES = [
  '', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const fmt = (n: number, currency: string) =>
  new Intl.NumberFormat('en-UG', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n);

type ActionType = 'submit' | 'review' | 'approve' | 'reject' | 'return' | 'close';

function LineItemTable({ items, currency, fiscalYear }: { items: LineItem[]; currency: string; fiscalYear: number }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  if (isMobile) {
    return (
      <Stack spacing={1.5}>
        {items.map((li) => (
          <Paper key={li.id} variant="outlined" sx={{ p: 1.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
              <Box minWidth={0}>
                <Typography fontWeight={600} sx={{ wordBreak: 'break-word' }}>{li.accountCode}</Typography>
                {li.accountName && (
                  <Typography variant="caption" color="text.secondary" display="block">
                    {li.accountName}
                  </Typography>
                )}
              </Box>
              <Typography fontWeight={700} sx={{ whiteSpace: 'nowrap' }}>
                {fmt(li.budgetedAmount, currency)}
              </Typography>
            </Stack>
            {li.description && (
              <Typography variant="body2" mt={0.5} sx={{ wordBreak: 'break-word' }}>{li.description}</Typography>
            )}
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              {[
                li.unitType,
                li.quantity != null && li.unitCost != null
                  ? `${li.quantity} × ${fmt(li.unitCost, currency)}`
                  : null,
                li.expectedMonth ? MONTH_NAMES[li.expectedMonth] : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Typography>
            {li.previousYearExpenditure != null && (
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                {fiscalYear - 1} Expenditure: {fmt(li.previousYearExpenditure, currency)}
              </Typography>
            )}
            {li.assumptions && (
              <Typography variant="caption" color="text.secondary" display="block" mt={0.5} sx={{ wordBreak: 'break-word' }}>
                {li.assumptions}
              </Typography>
            )}
          </Paper>
        ))}
      </Stack>
    );
  }
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Account</TableCell>
            <TableCell>Description</TableCell>
            <TableCell>Unit Type</TableCell>
            <TableCell align="right">Qty</TableCell>
            <TableCell align="right">Unit Cost</TableCell>
            <TableCell align="right">Budgeted Amount</TableCell>
            <TableCell align="right">{fiscalYear - 1} Expenditure</TableCell>
            <TableCell>Month</TableCell>
            <TableCell>Assumptions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((li) => (
            <TableRow key={li.id}>
              <TableCell>
                <Typography variant="body2" component="span">{li.accountCode}</Typography>
                {li.accountName && (
                  <Typography variant="caption" color="text.secondary" display="block">
                    {li.accountName}
                  </Typography>
                )}
              </TableCell>
              <TableCell>{li.description}</TableCell>
              <TableCell>{li.unitType}</TableCell>
              <TableCell align="right">{li.quantity ?? '—'}</TableCell>
              <TableCell align="right">
                {li.unitCost != null ? fmt(li.unitCost, currency) : '—'}
              </TableCell>
              <TableCell align="right">{fmt(li.budgetedAmount, currency)}</TableCell>
              <TableCell align="right">
                {li.previousYearExpenditure != null ? fmt(li.previousYearExpenditure, currency) : '—'}
              </TableCell>
              <TableCell>
                {li.expectedMonth ? MONTH_NAMES[li.expectedMonth] : '—'}
              </TableCell>
              <TableCell>{li.assumptions ?? '—'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default function BudgetDetail() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { id } = useParams<{ id: string }>();
  const { user } = useSelector((state: RootState) => state.core);
  const canEdit = hasAnyCapability(user, [
    appPermissions.roleFinanceView,
    appPermissions.roleFinanceEdit,
    appPermissions.roleBudgetEdit,
  ]);

  const [budget, setBudget] = useState<Budget | null>(null);
  const [summary, setSummary] = useState<AllocationSummary | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [actionDialog, setActionDialog] = useState<{ open: boolean; type: ActionType | null }>({
    open: false,
    type: null,
  });
  const [actionNotes, setActionNotes] = useState('');
  const [acting, setActing] = useState(false);

  const loadAll = () => {
    setLoading(true);
    get(
      `${remoteRoutes.budgets}/${id}`,
      (data: Budget) => {
        setBudget(data);
        setLoading(false);
      },
      (err: any) => {
        setError(err?.message ?? 'Failed to load budget');
        setLoading(false);
      },
    );

    get(`${remoteRoutes.budgets}/${id}/summary`, (data: AllocationSummary | null) => {
      setSummary(data);
    }, () => {});

    get(`${remoteRoutes.budgets}/${id}/history`, (data: HistoryEntry[]) => {
      setHistory(data);
    }, () => {});
  };

  useEffect(() => {
    loadAll();
  }, [id]);

  const openAction = (type: ActionType) => {
    setActionNotes('');
    setActionDialog({ open: true, type });
  };

  const closeAction = () => setActionDialog({ open: false, type: null });

  const executeAction = () => {
    if (!actionDialog.type) return;
    setActing(true);
    post(
      `${remoteRoutes.budgets}/${id}/${actionDialog.type}`,
      { notes: actionNotes || undefined },
      () => {
        toast.success(`Budget ${actionDialog.type} successful.`);
        setActing(false);
        closeAction();
        loadAll();
      },
      (err: any, res: any) => {
        let readableErr;
        if (res) {
          readableErr = res?.statusText + ', ' + res?.data.message;
        } else {
          readableErr = err?.message;
        }
        console.error(err);
        toast.error(readableErr ?? 'Action failed');
        setActing(false);
      },
    );
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !budget) {
    return (
      <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
        <Alert severity="error">{error ?? 'Budget not found'}</Alert>
      </Container>
    );
  }

  const { income, expenditure, net, currency } = budget;

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
      <Stack direction="row" alignItems="center" spacing={1} mb={3} flexWrap="wrap" useFlexGap>
        <IconButton onClick={() => navigate(localRoutes.budgets)}>
          <BackIcon />
        </IconButton>
        <Typography variant="h5" fontWeight={600} sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
          Budget #{budget.id} — FY{budget.fiscalYear}
        </Typography>
        <Chip
          label={budget.status}
          color={STATUS_COLORS[budget.status]}
          size="small"
          sx={{ ml: 1 }}
        />
        {budget.status === 'DRAFT' && canEdit && (
          <IconButton
            size="small"
            onClick={() => navigate(`/finance/budgets/${budget.id}/edit`)}
          >
            <EditIcon fontSize="small" />
          </IconButton>
        )}
      </Stack>

      {/* Header cards */}
      <Grid container spacing={2} mb={3}>
        {[
          { label: 'Location', value: budget.groupName ?? budget.groupId },
          { label: 'Fiscal Year', value: budget.fiscalYear },
          { label: 'Start Month', value: MONTH_NAMES[budget.fiscalYearStartMonth] },
          { label: 'Currency', value: currency },
          { label: 'Total Income', value: fmt(income.subtotal, currency) },
          { label: 'Total Expenditure', value: fmt(expenditure.total, currency) },
          { label: 'Net', value: fmt(net, currency) },
        ].map(({ label, value }) => (
          <Grid size={{ xs: 6, sm: 4, md: 2 }} key={label}>
            <Card variant="outlined">
              <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                <Typography variant="caption" color="text.secondary">{label}</Typography>
                <Typography variant="body2" fontWeight={600}>{value}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Approval actions */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 3 }} elevation={1}>
        <Typography variant="subtitle2" fontWeight={600} mb={1}>Actions</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {budget.status === 'DRAFT' && canEdit && (
            <Button
              size="small"
              variant="contained"
              startIcon={<SubmitIcon />}
              onClick={() => openAction('submit')}
            >
              Submit for Approval
            </Button>
          )}
          {budget.status === 'SUBMITTED' && (
            <>
              <Button size="small" variant="outlined" startIcon={<ReviewIcon />} onClick={() => openAction('review')}>
                Review
              </Button>
              <Button size="small" variant="contained" color="success" startIcon={<ApproveIcon />} onClick={() => openAction('approve')}>
                Approve
              </Button>
              <Button size="small" variant="outlined" color="warning" startIcon={<ReturnIcon />} onClick={() => openAction('return')}>
                Return for Revision
              </Button>
              <Button size="small" variant="outlined" color="error" startIcon={<RejectIcon />} onClick={() => openAction('reject')}>
                Reject
              </Button>
            </>
          )}
          {budget.status === 'APPROVED' && (
            <Button size="small" variant="outlined" color="error" startIcon={<CloseIcon />} onClick={() => openAction('close')}>
              Close
            </Button>
          )}
        </Stack>
      </Paper>

      {/* WHM allocation summary */}
      {summary && (
        <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 3 }} elevation={1}>
          <Typography variant="subtitle1" fontWeight={600} mb={1}>
            Allocation Summary (WHM Formula)
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Operational Income:{' '}
            <strong>{fmt(summary.operationalIncome, currency)}</strong>
          </Typography>
          <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
            {summary.buckets.map((b) => (
              <Card key={b.label} variant="outlined" sx={{ minWidth: { xs: 'calc(50% - 8px)', sm: 160 }, flex: { xs: '1 1 calc(50% - 8px)', sm: '0 0 auto' } }}>
                <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                  <Typography variant="caption" color="text.secondary">
                    {b.label} ({b.percentage}%)
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {fmt(b.amount, currency)}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </Paper>
      )}

      {/* Income */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 3 }} elevation={1}>
        <Typography variant="subtitle1" fontWeight={600} mb={2}>Income</Typography>
        {income.lineItems.length === 0 ? (
          <Typography variant="body2" color="text.secondary">No income line items.</Typography>
        ) : (
          <>
            <LineItemTable items={income.lineItems} currency={currency} fiscalYear={budget.fiscalYear} />
            <Box display="flex" justifyContent="flex-end" mt={1} px={1}>
              <Typography variant="body2" fontWeight={700}>
                Total Income: {fmt(income.subtotal, currency)}
              </Typography>
            </Box>
          </>
        )}
      </Paper>

      {/* Expenditure */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 3 }} elevation={1}>
        <Typography variant="subtitle1" fontWeight={600} mb={2}>Expenditure</Typography>

        {/* Operational */}
        {expenditure.operational.lineItems.length > 0 && (
          <Box mb={3}>
            <Typography variant="subtitle2" color="text.secondary" mb={1}>
              Operational Expenses
            </Typography>
            <LineItemTable items={expenditure.operational.lineItems} currency={currency} fiscalYear={budget.fiscalYear} />
            <Box display="flex" justifyContent="flex-end" mt={1} px={1}>
              <Typography variant="body2" fontWeight={600}>
                Subtotal: {fmt(expenditure.operational.subtotal, currency)}
              </Typography>
            </Box>
          </Box>
        )}

        {/* Capital Expenditure */}
        {expenditure.capitalExpenditure.lineItems.length > 0 && (
          <Box mb={2}>
            <Typography variant="subtitle2" color="text.secondary" mb={1}>
              Capital Expenditure
            </Typography>
            <LineItemTable items={expenditure.capitalExpenditure.lineItems} currency={currency} fiscalYear={budget.fiscalYear} />
            <Box display="flex" justifyContent="flex-end" mt={1} px={1}>
              <Typography variant="body2" fontWeight={600}>
                Subtotal: {fmt(expenditure.capitalExpenditure.subtotal, currency)}
              </Typography>
            </Box>
          </Box>
        )}

        <Box display="flex" justifyContent="flex-end" px={1} pt={1} borderTop={1} borderColor="divider">
          <Typography variant="body2" fontWeight={700}>
            Total Expenditure: {fmt(expenditure.total, currency)}
          </Typography>
        </Box>
      </Paper>

      {/* Net */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 3 }} elevation={1}>
        <Box display="flex" justifyContent="flex-end" px={1}>
          <Typography variant="body1" fontWeight={700}>
            Net (Income − Expenditure): {fmt(net, currency)}
          </Typography>
        </Box>
      </Paper>

      {/* Approval history */}
      {history.length > 0 && (
        <Paper sx={{ p: { xs: 1.5, sm: 2 } }} elevation={1}>
          <Typography variant="subtitle1" fontWeight={600} mb={2}>Approval History</Typography>
          {isMobile ? (
            <Stack spacing={1.5}>
              {history.map((h) => (
                <Paper key={h.id} variant="outlined" sx={{ p: 1.5 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                    <Typography fontWeight={600}>{h.action}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(h.createdAt).toLocaleString()}
                    </Typography>
                  </Stack>
                  <Typography variant="body2" color="text.secondary">
                    {h.performedByName} · Level {h.level}
                  </Typography>
                  {h.notes && (
                    <Typography variant="body2" mt={0.5} sx={{ wordBreak: 'break-word' }}>
                      {h.notes}
                    </Typography>
                  )}
                </Paper>
              ))}
            </Stack>
          ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Action</TableCell>
                  <TableCell>Level</TableCell>
                  <TableCell>By</TableCell>
                  <TableCell>Notes</TableCell>
                  <TableCell>Date</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {history.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell>{h.action}</TableCell>
                    <TableCell>{h.level}</TableCell>
                    <TableCell>{h.performedByName}</TableCell>
                    <TableCell>{h.notes ?? '—'}</TableCell>
                    <TableCell>{new Date(h.createdAt).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          )}
        </Paper>
      )}

      {/* Action dialog */}
      <Dialog open={actionDialog.open} onClose={closeAction} maxWidth="xs" fullWidth fullScreen={isMobile}>
        <DialogTitle>
          {actionDialog.type ? actionDialog.type.charAt(0).toUpperCase() + actionDialog.type.slice(1) : ''} Budget
        </DialogTitle>
        <DialogContent>
          <TextField
            label="Notes (optional)"
            multiline
            rows={3}
            fullWidth
            value={actionNotes}
            onChange={(e) => setActionNotes(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeAction} disabled={acting}>Cancel</Button>
          <Button
            variant="contained"
            onClick={executeAction}
            disabled={acting}
          >
            {acting ? <CircularProgress size={16} /> : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
