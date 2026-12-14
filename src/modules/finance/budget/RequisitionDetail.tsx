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
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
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
  AccountBalance as DisburseIcon,
  Assignment as AccountabilityIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { get, post } from '../../../utils/ajax';
import { remoteRoutes, localRoutes } from '../../../data/constants';

type RequisitionStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'DISBURSED' | 'CLOSED';

const STATUS_COLORS: Record<RequisitionStatus, 'default' | 'warning' | 'info' | 'success' | 'error'> = {
  DRAFT: 'default',
  SUBMITTED: 'warning',
  APPROVED: 'info',
  DISBURSED: 'success',
  CLOSED: 'error',
};

interface LineItem {
  id: number;
  accountCode: string;
  description: string;
  requestedAmount: number;
  approvedAmount?: number;
  sortOrder: number;
}

interface FundRequisition {
  id: number;
  groupId: number;
  fiscalYear: number;
  requisitionNumber: string;
  requisitionDate: string;
  periodStart?: string;
  periodEnd?: string;
  currency: string;
  status: RequisitionStatus;
  totalRequested: number;
  surplusFromPrevious: number;
  amountDue: number;
  disbursedFromAccountId?: number;
  lineItems: LineItem[];
}

interface HistoryEntry {
  id: number;
  action: string;
  level: number;
  performedByName: string;
  notes?: string;
  createdAt: string;
}

interface FinancialAccount {
  id: number;
  name: string;
  accountNumber?: string;
}

const fmt = (n: number, currency: string) =>
  new Intl.NumberFormat('en-UG', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(n));

type ActionType = 'submit' | 'review' | 'approve' | 'reject' | 'return' | 'disburse';

export default function RequisitionDetail() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { id } = useParams<{ id: string }>();

  const [requisition, setRequisition] = useState<FundRequisition | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [existingAccountabilityId, setExistingAccountabilityId] = useState<number | null>(null);

  const [actionDialog, setActionDialog] = useState<{ open: boolean; type: ActionType | null }>({
    open: false,
    type: null,
  });
  const [actionNotes, setActionNotes] = useState('');
  const [disbursedFromAccountId, setDisbursedFromAccountId] = useState('');
  const [acting, setActing] = useState(false);

  const loadAll = () => {
    setLoading(true);
    get(
      `${remoteRoutes.requisitions}/${id}`,
      (data: FundRequisition) => {
        setRequisition(data);
        setLoading(false);
      },
      (err: any) => {
        setError(err?.message ?? 'Failed to load requisition');
        setLoading(false);
      },
    );

    get(
      `${remoteRoutes.requisitions}/${id}/history`,
      (data: HistoryEntry[]) => setHistory(data),
      () => {},
    );

    get(
      `${remoteRoutes.accountabilities}?requisitionId=${id}`,
      (data: Array<{ id: number }>) => {
        if (data?.length) setExistingAccountabilityId(data[0].id);
        else setExistingAccountabilityId(null);
      },
      () => {},
    );
  };

  useEffect(() => {
    loadAll();
    get(
      remoteRoutes.financialAccounts,
      (data: FinancialAccount[]) => setAccounts(data),
      () => {},
    );
  }, [id]);

  const openAction = (type: ActionType) => {
    setActionNotes('');
    setDisbursedFromAccountId('');
    setActionDialog({ open: true, type });
  };

  const closeAction = () => setActionDialog({ open: false, type: null });

  const executeAction = () => {
    if (!actionDialog.type) return;

    if (actionDialog.type === 'disburse' && !disbursedFromAccountId) {
      toast.error('Please select the account to disburse from.');
      return;
    }

    setActing(true);

    const body =
      actionDialog.type === 'disburse'
        ? { disbursedFromAccountId: parseInt(disbursedFromAccountId), notes: actionNotes || undefined }
        : { notes: actionNotes || undefined };

    post(
      `${remoteRoutes.requisitions}/${id}/${actionDialog.type}`,
      body,
      () => {
        toast.success(`Requisition ${actionDialog.type} successful.`);
        setActing(false);
        closeAction();
        loadAll();
      },
      (err: any, res: any) => {
        let readableErr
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

  if (error || !requisition) {
    return (
      <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
        <Alert severity="error">{error ?? 'Requisition not found'}</Alert>
      </Container>
    );
  }

  const r = requisition;

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
      <Stack direction="row" alignItems="center" spacing={1} mb={3} flexWrap="wrap" useFlexGap>
        <IconButton onClick={() => navigate(localRoutes.requisitions)}>
          <BackIcon />
        </IconButton>
        <Typography variant="h5" fontWeight={600} sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' }, wordBreak: 'break-word' }}>
          {r.requisitionNumber}
        </Typography>
        <Chip
          label={r.status}
          color={STATUS_COLORS[r.status]}
          size="small"
          sx={{ ml: 1 }}
        />
        {r.status === 'DRAFT' && (
          <IconButton
            size="small"
            onClick={() => navigate(`/finance/requisitions/${r.id}/edit`)}
          >
            <EditIcon fontSize="small" />
          </IconButton>
        )}
      </Stack>

      {/* Header cards */}
      <Grid container spacing={2} mb={3}>
        {[
          { label: 'Location (Group)', value: r.groupId },
          { label: 'Fiscal Year', value: r.fiscalYear },
          { label: 'Date', value: r.requisitionDate },
          { label: 'Currency', value: r.currency },
          { label: 'Total Requested', value: fmt(r.totalRequested, r.currency) },
          { label: 'Surplus (Prev)', value: fmt(r.surplusFromPrevious, r.currency) },
          { label: 'Amount Due', value: fmt(r.amountDue, r.currency) },
        ].map(({ label, value }) => (
          <Grid size={{ xs: 6, sm: 4, md: 3 }} key={label}>
            <Card variant="outlined">
              <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                <Typography variant="caption" color="text.secondary">{label}</Typography>
                <Typography variant="body2" fontWeight={600}>{value}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
        {r.periodStart && (
          <Grid size={{ xs: 6, sm: 4, md: 3 }}>
            <Card variant="outlined">
              <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                <Typography variant="caption" color="text.secondary">Period</Typography>
                <Typography variant="body2" fontWeight={600}>
                  {r.periodStart} → {r.periodEnd ?? '…'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        )}
        {r.disbursedFromAccountId && (
          <Grid size={{ xs: 6, sm: 4, md: 3 }}>
            <Card variant="outlined">
              <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                <Typography variant="caption" color="text.secondary">Disbursed From Account</Typography>
                <Typography variant="body2" fontWeight={600}>
                  {accounts.find((a) => a.id === r.disbursedFromAccountId)?.name ?? `#${r.disbursedFromAccountId}`}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>

      {/* Approval actions */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 3 }} elevation={1}>
        <Typography variant="subtitle2" fontWeight={600} mb={1}>Actions</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {r.status === 'DRAFT' && (
            <Button size="small" variant="contained" startIcon={<SubmitIcon />} onClick={() => openAction('submit')}>
              Submit for Approval
            </Button>
          )}
          {r.status === 'SUBMITTED' && (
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
          {r.status === 'APPROVED' && (
            <Button size="small" variant="contained" color="primary" startIcon={<DisburseIcon />} onClick={() => openAction('disburse')}>
              Disburse
            </Button>
          )}
          {(r.status === 'DISBURSED' || r.status === 'CLOSED') && (
            existingAccountabilityId ? (
              <Button
                size="small"
                variant="outlined"
                color="secondary"
                startIcon={<AccountabilityIcon />}
                onClick={() => navigate(`/finance/accountabilities/${existingAccountabilityId}`)}
              >
                View Accountability
              </Button>
            ) : r.status === 'DISBURSED' ? (
              <Button
                size="small"
                variant="contained"
                color="secondary"
                startIcon={<AccountabilityIcon />}
                onClick={() => navigate(`/finance/accountabilities/new?requisitionId=${r.id}`)}
              >
                Create Accountability
              </Button>
            ) : null
          )}
        </Stack>
      </Paper>

      {/* Line items */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 3 }} elevation={1}>
        <Typography variant="subtitle1" fontWeight={600} mb={2}>Line Items</Typography>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Account</TableCell>
                <TableCell>Description</TableCell>
                <TableCell align="right">Requested</TableCell>
                <TableCell align="right">Approved</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {r.lineItems.map((li) => (
                <TableRow key={li.id}>
                  <TableCell>{li.accountCode}</TableCell>
                  <TableCell>{li.description}</TableCell>
                  <TableCell align="right">{fmt(li.requestedAmount, r.currency)}</TableCell>
                  <TableCell align="right">
                    {li.approvedAmount != null ? fmt(li.approvedAmount, r.currency) : '—'}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell colSpan={2} align="right" sx={{ fontWeight: 600 }}>Total</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  {fmt(r.totalRequested, r.currency)}
                </TableCell>
                <TableCell />
              </TableRow>
              <TableRow>
                <TableCell colSpan={2} align="right" color="text.secondary">Less Surplus from Prev. Req.</TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary' }}>
                  ({fmt(r.surplusFromPrevious, r.currency)})
                </TableCell>
                <TableCell />
              </TableRow>
              <TableRow>
                <TableCell colSpan={2} align="right" sx={{ fontWeight: 700 }}>Amount Due</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  {fmt(r.amountDue, r.currency)}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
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
            <Table size="small" sx={{ minWidth: 520 }}>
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
          {actionDialog.type
            ? actionDialog.type.charAt(0).toUpperCase() + actionDialog.type.slice(1)
            : ''}{' '}
          Requisition
        </DialogTitle>
        <DialogContent>
          {actionDialog.type === 'disburse' && (
            <FormControl fullWidth sx={{ mt: 2, mb: 1 }}>
              <InputLabel>Disburse From Account *</InputLabel>
              <Select
                value={disbursedFromAccountId}
                label="Disburse From Account *"
                onChange={(e) => setDisbursedFromAccountId(e.target.value)}
              >
                {accounts.map((a) => (
                  <MenuItem key={a.id} value={String(a.id)}>
                    {a.name}{a.accountNumber ? ` (${a.accountNumber})` : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
          <TextField
            label={actionDialog.type === 'disburse' ? 'Notes (optional)' : 'Notes (optional)'}
            multiline
            rows={3}
            fullWidth
            value={actionNotes}
            onChange={(e) => setActionNotes(e.target.value)}
            sx={{ mt: actionDialog.type === 'disburse' ? 1 : 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeAction} disabled={acting}>Cancel</Button>
          <Button variant="contained" onClick={executeAction} disabled={acting}>
            {acting ? <CircularProgress size={16} /> : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
