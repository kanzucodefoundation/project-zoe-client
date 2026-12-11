import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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
  Divider,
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
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Edit as EditIcon,
  Send as SubmitIcon,
  CheckCircle as ApproveIcon,
  RateReview as ReviewIcon,
  Cancel as RejectIcon,
  Undo as ReturnIcon,
  PlayArrow as ActivateIcon,
  Lock as CloseIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { get, post } from '../../../utils/ajax';
import { remoteRoutes, localRoutes } from '../../../data/constants';

type BudgetStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'ACTIVE' | 'CLOSED';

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
  description: string;
  unitType: string;
  quantity?: number;
  unitCost?: number;
  budgetedAmount: number;
  assumptions?: string;
  expectedMonth?: number;
  sortOrder: number;
}

interface Budget {
  id: number;
  groupId: number;
  fiscalYear: number;
  fiscalYearStartMonth: number;
  currency: string;
  status: BudgetStatus;
  lineItems: LineItem[];
}

const STATUS_COLORS: Record<BudgetStatus, 'default' | 'warning' | 'info' | 'success' | 'error'> = {
  DRAFT: 'default',
  SUBMITTED: 'warning',
  APPROVED: 'info',
  ACTIVE: 'success',
  CLOSED: 'error',
};

const MONTH_NAMES = [
  '', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const fmt = (n: number, currency: string) =>
  new Intl.NumberFormat('en-UG', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n);

type ActionType = 'submit' | 'review' | 'approve' | 'reject' | 'return' | 'activate' | 'close';

export default function BudgetDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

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
      (err: any) => {
        toast.error(err?.message ?? 'Action failed');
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
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Alert severity="error">{error ?? 'Budget not found'}</Alert>
      </Container>
    );
  }

  const totalBudgeted = budget.lineItems.reduce((s, li) => s + Number(li.budgetedAmount), 0);

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1} mb={3}>
        <IconButton onClick={() => navigate(localRoutes.budgets)}>
          <BackIcon />
        </IconButton>
        <Typography variant="h5" fontWeight={600}>
          Budget #{budget.id} — FY{budget.fiscalYear}
        </Typography>
        <Chip
          label={budget.status}
          color={STATUS_COLORS[budget.status]}
          size="small"
          sx={{ ml: 1 }}
        />
        {budget.status === 'DRAFT' && (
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
          { label: 'Location (Group)', value: budget.groupId },
          { label: 'Fiscal Year', value: budget.fiscalYear },
          { label: 'Start Month', value: MONTH_NAMES[budget.fiscalYearStartMonth] },
          { label: 'Currency', value: budget.currency },
          { label: 'Total Budgeted', value: fmt(totalBudgeted, budget.currency) },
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
      <Paper sx={{ p: 2, mb: 3 }} elevation={1}>
        <Typography variant="subtitle2" fontWeight={600} mb={1}>Actions</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          {budget.status === 'DRAFT' && (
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
            <Button size="small" variant="contained" color="success" startIcon={<ActivateIcon />} onClick={() => openAction('activate')}>
              Activate
            </Button>
          )}
          {(budget.status === 'APPROVED' || budget.status === 'ACTIVE') && (
            <Button size="small" variant="outlined" color="error" startIcon={<CloseIcon />} onClick={() => openAction('close')}>
              Close
            </Button>
          )}
        </Stack>
      </Paper>

      {/* WHM allocation summary */}
      {summary && (
        <Paper sx={{ p: 2, mb: 3 }} elevation={1}>
          <Typography variant="subtitle1" fontWeight={600} mb={1}>
            Allocation Summary (WHM Formula)
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Operational Income:{' '}
            <strong>{fmt(summary.operationalIncome, budget.currency)}</strong>
          </Typography>
          <Stack direction="row" spacing={2} flexWrap="wrap">
            {summary.buckets.map((b) => (
              <Card key={b.label} variant="outlined" sx={{ minWidth: 160 }}>
                <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                  <Typography variant="caption" color="text.secondary">
                    {b.label} ({b.percentage}%)
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {fmt(b.amount, budget.currency)}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </Paper>
      )}

      {/* Line items */}
      <Paper sx={{ p: 2, mb: 3 }} elevation={1}>
        <Typography variant="subtitle1" fontWeight={600} mb={2}>Line Items</Typography>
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
                <TableCell>Month</TableCell>
                <TableCell>Assumptions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {budget.lineItems.map((li) => (
                <TableRow key={li.id}>
                  <TableCell>{li.accountCode}</TableCell>
                  <TableCell>{li.description}</TableCell>
                  <TableCell>{li.unitType}</TableCell>
                  <TableCell align="right">{li.quantity ?? '—'}</TableCell>
                  <TableCell align="right">
                    {li.unitCost != null ? fmt(li.unitCost, budget.currency) : '—'}
                  </TableCell>
                  <TableCell align="right">{fmt(li.budgetedAmount, budget.currency)}</TableCell>
                  <TableCell>
                    {li.expectedMonth ? MONTH_NAMES[li.expectedMonth] : '—'}
                  </TableCell>
                  <TableCell>{li.assumptions ?? '—'}</TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell colSpan={5} align="right" sx={{ fontWeight: 600 }}>Total</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>
                  {fmt(totalBudgeted, budget.currency)}
                </TableCell>
                <TableCell colSpan={2} />
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Approval history */}
      {history.length > 0 && (
        <Paper sx={{ p: 2 }} elevation={1}>
          <Typography variant="subtitle1" fontWeight={600} mb={2}>Approval History</Typography>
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
        </Paper>
      )}

      {/* Action dialog */}
      <Dialog open={actionDialog.open} onClose={closeAction} maxWidth="xs" fullWidth>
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
