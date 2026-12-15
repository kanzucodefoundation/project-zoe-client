import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import {
  ArrowBack as BackIcon,
  Send as SubmitIcon,
  CheckCircle as ApproveIcon,
  RateReview as ReviewIcon,
  Cancel as RejectIcon,
  Undo as ReturnIcon,
  Lock as CloseIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { get, post, put, del } from '../../../utils/ajax';
import { remoteRoutes } from '../../../data/constants';

type AccountabilityStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED';

const STATUS_COLORS: Record<
  AccountabilityStatus,
  'default' | 'warning' | 'success'
> = {
  DRAFT: 'default',
  SUBMITTED: 'warning',
  APPROVED: 'success',
};

interface LineItem {
  id: number;
  requisitionLineItemId: number | null;
  accountCode: string;
  description: string;
  amountBudgeted: number;
  amountExpended: number;
  variance: number;
  sortOrder: number;
}

interface FundAccountability {
  id: number;
  requisitionId: number;
  groupId: number;
  amountReceived: number;
  additionalFundsReceived: number;
  closingBalance: number;
  status: AccountabilityStatus;
  lineItems: LineItem[];
  requisition?: {
    requisitionNumber: string;
    currency: string;
    amountDue: number;
    status: string;
  };
}

interface BalanceSummary {
  amountReceived: number;
  additionalFundsReceived: number;
  totalReceived: number;
  totalExpended: number;
  closingBalance: number;
}

interface HistoryEntry {
  id: number;
  action: string;
  level: number;
  performedByName: string;
  notes?: string;
  createdAt: string;
}

type ActionType =
  | 'submit'
  | 'review'
  | 'approve'
  | 'reject'
  | 'return'
  | 'close';

const fmt = (n: number, currency = 'UGX') =>
  new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(n));

export default function AccountabilityDetail() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const requisitionIdParam = searchParams.get('requisitionId');

  const [accountability, setAccountability] =
    useState<FundAccountability | null>(null);
  const [balance, setBalance] = useState<BalanceSummary | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const createCalledRef = useRef(false);

  // Inline editing state
  const [pendingExpended, setPendingExpended] = useState<
    Record<number, string>
  >({});
  const [pendingReceived, setPendingReceived] = useState('');
  const [pendingAdditional, setPendingAdditional] = useState('');
  const [saving, setSaving] = useState(false);

  // Unplanned line item dialog
  const [unplannedDialog, setUnplannedDialog] = useState(false);
  const [unplannedCode, setUnplannedCode] = useState('');
  const [unplannedDesc, setUnplannedDesc] = useState('');
  const [unplannedAmount, setUnplannedAmount] = useState('');
  const [addingUnplanned, setAddingUnplanned] = useState(false);

  // Approval action dialog
  const [actionDialog, setActionDialog] = useState<{
    open: boolean;
    type: ActionType | null;
  }>({ open: false, type: null });
  const [actionNotes, setActionNotes] = useState('');
  const [acting, setActing] = useState(false);

  const currency =
    accountability?.requisition?.currency ?? 'UGX';

  const loadAll = (accId: string) => {
    get(
      `${remoteRoutes.accountabilities}/${accId}`,
      (data: FundAccountability) => {
        setAccountability(data);
        setPendingReceived(String(data.amountReceived));
        setPendingAdditional(String(data.additionalFundsReceived));
        const exp: Record<number, string> = {};
        data.lineItems.forEach((li) => {
          exp[li.id] = String(li.amountExpended);
        });
        setPendingExpended(exp);
        setLoading(false);
      },
      (err: any) => {
        setError(err?.message ?? 'Failed to load accountability');
        setLoading(false);
      },
    );

    get(
      `${remoteRoutes.accountabilities}/${accId}/balance`,
      (data: BalanceSummary) => setBalance(data),
      () => {},
    );

    get(
      `${remoteRoutes.accountabilities}/${accId}/history`,
      (data: HistoryEntry[]) => setHistory(data),
      () => {},
    );
  };

  useEffect(() => {
    if (id) {
      loadAll(id);
    } else if (requisitionIdParam) {
      if (createCalledRef.current) return;
      createCalledRef.current = true;
      setCreating(true);
      post(
        remoteRoutes.accountabilities,
        { requisitionId: parseInt(requisitionIdParam) },
        (data: FundAccountability) => {
          setCreating(false);
          navigate(`/finance/accountabilities/${data.id}`, { replace: true });
        },
        (err: any, res: any) => {
          setCreating(false);
          let readableErr
          if (res) {
            readableErr = res?.statusText + ', ' + res?.data.message;
          } else {
            readableErr = err?.message;
          }
          console.error(err?.message);
          setError(
            readableErr ??
              'Failed to create accountability. The requisition may not be DISBURSED, or an accountability already exists.',
          );
          setLoading(false);
        },
      );
    } else {
      setError('No accountability ID or requisition ID provided.');
      setLoading(false);
    }
  }, [id, requisitionIdParam]);

  // Recompute live balance whenever pending values change
  useEffect(() => {
    if (!accountability) return;
    const totalReceived =
      Number(pendingReceived || 0) + Number(pendingAdditional || 0);
    const totalExpended = accountability.lineItems.reduce((sum, li) => {
      return sum + Number(pendingExpended[li.id] ?? li.amountExpended);
    }, 0);
    setBalance({
      amountReceived: Number(pendingReceived || 0),
      additionalFundsReceived: Number(pendingAdditional || 0),
      totalReceived,
      totalExpended,
      closingBalance: totalReceived - totalExpended,
    });
  }, [pendingReceived, pendingAdditional, pendingExpended, accountability]);

  const saveChanges = () => {
    if (!accountability) return;
    setSaving(true);
    const lineItems = accountability.lineItems.map((li) => ({
      id: li.id,
      amountExpended: Number(pendingExpended[li.id] ?? li.amountExpended),
    }));
    put(
      `${remoteRoutes.accountabilities}/${accountability.id}`,
      {
        amountReceived: Number(pendingReceived),
        additionalFundsReceived: Number(pendingAdditional),
        lineItems,
      },
      () => {
        toast.success('Changes saved.');
        setSaving(false);
        loadAll(String(accountability.id));
      },
      (err: any, res: any) => {
        let readableErr
        if (res) {
          readableErr = res?.statusText + ', ' + res?.data.message;
        } else {
          readableErr = err?.message;
        }
        console.error(err?.message);
        toast.error(readableErr ?? 'Save failed');
        setSaving(false);
      },
    );
  };

  const addUnplanned = () => {
    if (!accountability) return;
    if (!unplannedCode || !unplannedDesc || !unplannedAmount) {
      toast.error('All fields are required for an unplanned line item.');
      return;
    }
    setAddingUnplanned(true);
    post(
      `${remoteRoutes.accountabilities}/${accountability.id}/line-items/unplanned`,
      {
        accountCode: unplannedCode,
        description: unplannedDesc,
        amountExpended: Number(unplannedAmount),
      },
      () => {
        toast.success('Unplanned line item added.');
        setAddingUnplanned(false);
        setUnplannedDialog(false);
        setUnplannedCode('');
        setUnplannedDesc('');
        setUnplannedAmount('');
        loadAll(String(accountability.id));
      },
      (err: any, res: any) => {
        let readableErr
        if (res) {
          readableErr = res?.statusText + ', ' + res?.data.message;
        } else {
          readableErr = err?.message;
        }
        console.error(err?.message);
        toast.error(readableErr ?? 'Failed to add line item');
        setAddingUnplanned(false);
      },
    );
  };

  const deleteUnplanned = (lineItemId: number) => {
    if (!accountability) return;
    del(
      `${remoteRoutes.accountabilities}/${accountability.id}/line-items/${lineItemId}`,
      () => {
        toast.success('Line item removed.');
        loadAll(String(accountability.id));
      },
      (err: any, res: any) => {
        let readableErr
        if (res) {
          readableErr = res?.statusText + ', ' + res?.data.message;
        } else {
          readableErr = err?.message;
        }
        console.error(err?.message);
        toast.error(readableErr ?? 'Failed to remove');
      } 
    );
  };

  const openAction = (type: ActionType) => {
    setActionNotes('');
    setActionDialog({ open: true, type });
  };

  const closeActionDialog = () => setActionDialog({ open: false, type: null });

  const executeAction = () => {
    if (!actionDialog.type || !accountability) return;
    setActing(true);

    const isClose = actionDialog.type === 'close';
    const url = `${remoteRoutes.accountabilities}/${accountability.id}/${actionDialog.type}`;
    const body = isClose ? {} : { notes: actionNotes || undefined };

    post(
      url,
      body,
      (data: FundAccountability) => {
        toast.success(
          isClose
            ? `Accountability closed. Closing balance of ${fmt(data.closingBalance, currency)} will carry forward as surplus on the next requisition.`
            : `Action "${actionDialog.type}" completed.`,
        );
        setActing(false);
        closeActionDialog();
        loadAll(String(accountability.id));
      },
      (err: any, res: any) => {
        setCreating(false);
        let readableErr
        if (res) {
          readableErr = res?.statusText + ', ' + res?.data.message;
        } else {
          readableErr = err?.message;
        }
        console.error(err?.message);
        toast.error(readableErr ?? 'Action failed');
        setActing(false);
      },
    );
  };

  if (creating) {
    return (
      <Box display="flex" flexDirection="column" alignItems="center" py={8} gap={2}>
        <CircularProgress />
        <Typography color="text.secondary">Creating accountability…</Typography>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !accountability) {
    return (
      <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
        <Alert severity="error">{error ?? 'Accountability not found'}</Alert>
        <Button sx={{ mt: 2 }} onClick={() => navigate('/finance/accountabilities')}>
          Back to list
        </Button>
      </Container>
    );
  }

  const a = accountability;
  const isDraft = a.status === 'DRAFT';
  const isRequisitionClosed = a.requisition?.status === 'CLOSED';

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
      {/* Header */}
      <Stack direction="row" alignItems="center" spacing={1} mb={3} flexWrap="wrap" useFlexGap>
        <IconButton onClick={() => navigate('/finance/accountabilities')}>
          <BackIcon />
        </IconButton>
        <Typography variant="h5" fontWeight={600} sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
          Accountability #{a.id}
        </Typography>
        <Chip
          label={a.status}
          color={STATUS_COLORS[a.status]}
          size="small"
          sx={{ ml: 1 }}
        />
        <Button
          size="small"
          variant="text"
          onClick={() => navigate(`/finance/requisitions/${a.requisitionId}`)}
        >
          ← Req #{a.requisitionId}
          {a.requisition?.requisitionNumber
            ? ` (${a.requisition.requisitionNumber})`
            : ''}
        </Button>
      </Stack>

      {/* Received amounts (editable when DRAFT) */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 3 }} elevation={1}>
        <Typography variant="subtitle2" fontWeight={600} mb={2}>
          Funds Received
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              label="Amount Received"
              value={pendingReceived}
              onChange={(e) => setAmountField(e.target.value, setPendingReceived)}
              type="number"
              fullWidth
              size="small"
              disabled={!isDraft}
              helperText="Should equal requisition amount due"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              label="Additional Funds Received"
              value={pendingAdditional}
              onChange={(e) =>
                setAmountField(e.target.value, setPendingAdditional)
              }
              type="number"
              fullWidth
              size="small"
              disabled={!isDraft}
              helperText="Any extra top-up funds"
            />
          </Grid>
        </Grid>
      </Paper>

      {/* Approval actions */}
      {!isRequisitionClosed &&
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 3 }} elevation={1}>
        <Typography variant="subtitle2" fontWeight={600} mb={1}>
          Actions
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {isDraft && (
            <>
              <Button
                size="small"
                variant="contained"
                color="primary"
                onClick={saveChanges}
                disabled={saving}
                startIcon={saving ? <CircularProgress size={14} /> : undefined}
              >
                Save Changes
              </Button>
              <Button
                size="small"
                variant="contained"
                startIcon={<SubmitIcon />}
                onClick={() => openAction('submit')}
              >
                Submit for Approval
              </Button>
            </>
          )}
          {a.status === 'SUBMITTED' && (
            <>
              <Button
                size="small"
                variant="outlined"
                startIcon={<ReviewIcon />}
                onClick={() => openAction('review')}
              >
                Review
              </Button>
              <Button
                size="small"
                variant="contained"
                color="success"
                startIcon={<ApproveIcon />}
                onClick={() => openAction('approve')}
              >
                Approve
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="warning"
                startIcon={<ReturnIcon />}
                onClick={() => openAction('return')}
              >
                Return for Revision
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="error"
                startIcon={<RejectIcon />}
                onClick={() => openAction('reject')}
              >
                Reject
              </Button>
            </>
          )}
          {a.status === 'APPROVED' && !isRequisitionClosed && (
            <Tooltip title="Closing balance will carry forward as surplus on the next requisition">
              <Button
                size="small"
                variant="contained"
                color="secondary"
                startIcon={<CloseIcon />}
                onClick={() => openAction('close')}
              >
                Close Accountability Cycle
              </Button>
            </Tooltip>
          )}
        </Stack>
      </Paper>
      }

      {/* Line items table */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 3 }} elevation={1}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          useFlexGap
          spacing={1}
          mb={2}
        >
          <Typography variant="subtitle1" fontWeight={600}>
            Expenditure
          </Typography>
          {isDraft && (
            <Button
              size="small"
              startIcon={<AddIcon />}
              onClick={() => setUnplannedDialog(true)}
            >
              Add Unplanned Item
            </Button>
          )}
        </Stack>

        {isMobile ? (
          <Stack spacing={1.5}>
            {a.lineItems.map((li) => {
              const expended = Number(pendingExpended[li.id] ?? li.amountExpended);
              const liveVariance = Number(li.amountBudgeted) - expended;
              const isUnplanned = li.requisitionLineItemId === null;
              return (
                <Paper
                  key={li.id}
                  variant="outlined"
                  sx={{ p: 1.5, ...(isUnplanned ? { bgcolor: 'action.hover' } : {}) }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                    <Box minWidth={0}>
                      <Typography fontWeight={600} sx={{ wordBreak: 'break-word' }}>
                        {li.accountCode}
                        {isUnplanned && (
                          <Chip label="unplanned" size="small" variant="outlined" sx={{ ml: 1, fontSize: 10 }} />
                        )}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
                        {li.description}
                      </Typography>
                    </Box>
                    {isDraft && isUnplanned && (
                      <IconButton size="small" color="error" aria-label="Remove unplanned item" onClick={() => deleteUnplanned(li.id)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Stack>
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: 2, rowGap: 1, mt: 1.5 }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">Budgeted</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {isUnplanned ? '—' : fmt(li.amountBudgeted, currency)}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">Variance</Typography>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        color={liveVariance >= 0 ? 'success.main' : 'error.main'}
                      >
                        {fmt(liveVariance, currency)}
                      </Typography>
                    </Box>
                  </Box>
                  <Box mt={1.5}>
                    {isDraft ? (
                      <TextField
                        label="Expended"
                        size="small"
                        type="number"
                        fullWidth
                        value={pendingExpended[li.id] ?? li.amountExpended}
                        onChange={(e) =>
                          setPendingExpended((prev) => ({ ...prev, [li.id]: e.target.value }))
                        }
                      />
                    ) : (
                      <>
                        <Typography variant="caption" color="text.secondary" display="block">Expended</Typography>
                        <Typography variant="body2" fontWeight={600}>{fmt(li.amountExpended, currency)}</Typography>
                      </>
                    )}
                  </Box>
                </Paper>
              );
            })}
          </Stack>
        ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Account</TableCell>
                <TableCell>Description</TableCell>
                <TableCell align="right">Budgeted</TableCell>
                <TableCell align="right" sx={{ minWidth: 160 }}>
                  Expended
                </TableCell>
                <TableCell align="right">Variance</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {a.lineItems.map((li) => {
                const expended = Number(pendingExpended[li.id] ?? li.amountExpended);
                const liveVariance = Number(li.amountBudgeted) - expended;
                const isUnplanned = li.requisitionLineItemId === null;
                return (
                  <TableRow
                    key={li.id}
                    sx={isUnplanned ? { bgcolor: 'action.hover' } : {}}
                  >
                    <TableCell>
                      {li.accountCode}
                      {isUnplanned && (
                        <Chip
                          label="unplanned"
                          size="small"
                          variant="outlined"
                          sx={{ ml: 1, fontSize: 10 }}
                        />
                      )}
                    </TableCell>
                    <TableCell>{li.description}</TableCell>
                    <TableCell align="right">
                      {isUnplanned ? '—' : fmt(li.amountBudgeted, currency)}
                    </TableCell>
                    <TableCell align="right">
                      {isDraft ? (
                        <TextField
                          size="small"
                          type="number"
                          value={pendingExpended[li.id] ?? li.amountExpended}
                          onChange={(e) =>
                            setPendingExpended((prev) => ({
                              ...prev,
                              [li.id]: e.target.value,
                            }))
                          }
                          inputProps={{ style: { textAlign: 'right' } }}
                          sx={{ width: 140 }}
                        />
                      ) : (
                        fmt(li.amountExpended, currency)
                      )}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        color:
                          liveVariance >= 0 ? 'success.main' : 'error.main',
                        fontWeight: 600,
                      }}
                    >
                      {fmt(liveVariance, currency)}
                    </TableCell>
                    <TableCell>
                      {isDraft && isUnplanned && (
                        <Tooltip title="Remove unplanned item">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => deleteUnplanned(li.id)}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
        )}
      </Paper>

      {/* Closing balance summary */}
      {balance && (
        <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 3 }} elevation={1}>
          <Typography variant="subtitle1" fontWeight={600} mb={2}>
            Summary
          </Typography>
          <Grid container spacing={2}>
            {[
              { label: 'Amount Received', value: fmt(balance.amountReceived, currency) },
              { label: 'Additional Funds', value: fmt(balance.additionalFundsReceived, currency) },
              {
                label: 'Total Received',
                value: fmt(balance.totalReceived, currency),
                bold: true,
              },
              {
                label: 'Total Expended',
                value: fmt(balance.totalExpended, currency),
                bold: true,
                color: 'error.main',
              },
              {
                label: 'Closing Balance',
                value: fmt(balance.closingBalance, currency),
                bold: true,
                color:
                  balance.closingBalance >= 0 ? 'success.main' : 'error.main',
                caption:
                  a.status === 'APPROVED'
                    ? 'Will carry forward as surplus on next requisition'
                    : undefined,
              },
            ].map(({ label, value, bold, color, caption }) => (
              <Grid size={{ xs: 6, sm: 4, md: 3 }} key={label}>
                <Card
                  variant="outlined"
                  sx={
                    label === 'Closing Balance'
                      ? { borderColor: 'primary.main', borderWidth: 2 }
                      : {}
                  }
                >
                  <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Typography variant="caption" color="text.secondary">
                      {label}
                    </Typography>
                    <Typography
                      variant="body2"
                      fontWeight={bold ? 700 : 400}
                      color={color ?? 'text.primary'}
                    >
                      {value}
                    </Typography>
                    {caption && (
                      <Typography variant="caption" color="text.secondary">
                        {caption}
                      </Typography>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Paper>
      )}

      {/* Approval history */}
      {history.length > 0 && (
        <Paper sx={{ p: { xs: 1.5, sm: 2 } }} elevation={1}>
          <Typography variant="subtitle1" fontWeight={600} mb={2}>
            Approval History
          </Typography>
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
                    <TableCell>
                      {new Date(h.createdAt).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          )}
        </Paper>
      )}

      {/* Add unplanned line item dialog */}
      <Dialog
        open={unplannedDialog}
        onClose={() => setUnplannedDialog(false)}
        maxWidth="xs"
        fullWidth
        fullScreen={isMobile}
      >
        <DialogTitle>Add Unplanned Expenditure</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Account Code"
              value={unplannedCode}
              onChange={(e) => setUnplannedCode(e.target.value.toUpperCase())}
              size="small"
              fullWidth
              placeholder="e.g. E141"
            />
            <TextField
              label="Description"
              value={unplannedDesc}
              onChange={(e) => setUnplannedDesc(e.target.value)}
              size="small"
              fullWidth
            />
            <TextField
              label="Amount Expended"
              value={unplannedAmount}
              onChange={(e) => setUnplannedAmount(e.target.value)}
              type="number"
              size="small"
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setUnplannedDialog(false)}
            disabled={addingUnplanned}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={addUnplanned}
            disabled={addingUnplanned}
          >
            {addingUnplanned ? <CircularProgress size={16} /> : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Approval action dialog */}
      <Dialog
        open={actionDialog.open}
        onClose={closeActionDialog}
        maxWidth="xs"
        fullWidth
        fullScreen={isMobile}
      >
        <DialogTitle>
          {actionDialog.type === 'close'
            ? 'Close Accountability Cycle'
            : `${(actionDialog.type ?? '').charAt(0).toUpperCase() + (actionDialog.type ?? '').slice(1)} Accountability`}
        </DialogTitle>
        <DialogContent>
          {actionDialog.type === 'close' ? (
            <Alert severity="info" sx={{ mt: 1 }}>
              Closing this accountability will mark the linked requisition as{' '}
              <strong>CLOSED</strong>. The closing balance of{' '}
              <strong>
                {fmt(balance?.closingBalance ?? 0, currency)}
              </strong>{' '}
              will carry forward as the surplus deduction on the next
              requisition.
            </Alert>
          ) : (
            <TextField
              label="Notes (optional)"
              multiline
              rows={3}
              fullWidth
              value={actionNotes}
              onChange={(e) => setActionNotes(e.target.value)}
              sx={{ mt: 2 }}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeActionDialog} disabled={acting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={executeAction}
            disabled={acting}
            color={
              actionDialog.type === 'reject' || actionDialog.type === 'return'
                ? 'warning'
                : actionDialog.type === 'close'
                  ? 'secondary'
                  : 'primary'
            }
          >
            {acting ? <CircularProgress size={16} /> : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

function setAmountField(val: string, setter: (v: string) => void) {
  setter(val);
}
