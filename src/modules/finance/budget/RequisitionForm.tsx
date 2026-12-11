import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  FormControl,
  IconButton,
  InputAdornment,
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
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Save as SaveIcon,
  ArrowBack as BackIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { get, post, put } from '../../../utils/ajax';
import { remoteRoutes, localRoutes } from '../../../data/constants';

interface ChartOfAccount {
  id: number;
  code: string;
  name: string;
  type: string;
  isActive: boolean;
}

interface LocationGroup {
  id: number;
  name: string;
}

interface ApprovedBudget {
  id: number;
  groupId: number;
  fiscalYear: number;
  currency: string;
}

interface LineItemForm {
  id?: number;
  accountCode: string;
  description: string;
  requestedAmount: string;
  sortOrder: number;
}


const emptyLine = (idx: number): LineItemForm => ({
  accountCode: '',
  description: '',
  requestedAmount: '',
  sortOrder: idx,
});

const fmt = (n: number, currency: string) =>
  new Intl.NumberFormat('en-UG', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n);

export default function RequisitionForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;

  const [budgetId, setBudgetId] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [requisitionDate, setRequisitionDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [currency, setCurrency] = useState('UGX');
  const [surplusFromPrevious, setSurplusFromPrevious] = useState<number>(0);
  const [lineItems, setLineItems] = useState<LineItemForm[]>([emptyLine(0)]);
  const [coa, setCoa] = useState<ChartOfAccount[]>([]);
  const [locations, setLocations] = useState<LocationGroup[]>([]);
  const [approvedBudgets, setApprovedBudgets] = useState<ApprovedBudget[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [disbursedBlock, setDisbursedBlock] = useState<{ number: string; id: number } | null>(null);
  const isMobile = useMediaQuery('(max-width:600px)');

  useEffect(() => {
    if (!selectedLocationId || isEdit) {
      setDisbursedBlock(null);
      return;
    }
    get(
      `${remoteRoutes.requisitions}?groupId=${selectedLocationId}&status=DISBURSED`,
      (data: any[]) => {
        if (data.length > 0) {
          setDisbursedBlock({ number: data[0].requisitionNumber, id: data[0].id });
        } else {
          setDisbursedBlock(null);
        }
      },
      () => {},
    );
  }, [selectedLocationId, isEdit]);

  const budgetsForLocation = approvedBudgets.filter(
    (b) => String(b.groupId) === selectedLocationId,
  );
  // const selectedBudget = approvedBudgets.find((b) => String(b.id) === budgetId);

  useEffect(() => {
    get(
      `${remoteRoutes.chartOfAccounts}?isActive=true`,
      (data: ChartOfAccount[]) => setCoa(data),
      () => {},
    );

    get(
      `${remoteRoutes.groups}?purpose=location`,
      (data: any) => {
        const flatten = (nodes: any[]): LocationGroup[] =>
          nodes.flatMap((n) => [{ id: n.id, name: n.name }, ...flatten(n.children ?? [])]);
        setLocations(flatten(Array.isArray(data) ? data : []));
      },
      () => {},
    );

    get(
      `${remoteRoutes.budgets}?status=APPROVED`,
      (data: any) => setApprovedBudgets(Array.isArray(data) ? data : []),
      () => {},
    );

    if (isEdit) {
      setLoading(true);
      get(
        `${remoteRoutes.requisitions}/${id}`,
        (data: any) => {
          setBudgetId(String(data.budgetId ?? ''));
          setSelectedLocationId(String(data.groupId ?? ''));
          setRequisitionDate(data.requisitionDate ?? '');
          setPeriodStart(data.periodStart ?? '');
          setPeriodEnd(data.periodEnd ?? '');
          setCurrency(data.currency);
          setSurplusFromPrevious(Number(data.surplusFromPrevious ?? 0));
          if (data.lineItems?.length) {
            setLineItems(
              data.lineItems.map((li: any) => ({
                id: li.id,
                accountCode: li.accountCode,
                description: li.description,
                requestedAmount: String(li.requestedAmount),
                sortOrder: li.sortOrder,
              })),
            );
          }
          setLoading(false);
        },
        (err: any) => {
          setError(err?.message ?? 'Failed to load requisition');
          setLoading(false);
        },
      );
    }
  }, [id, isEdit]);

  const totalRequested = lineItems.reduce(
    (sum, li) => sum + (parseFloat(li.requestedAmount) || 0),
    0,
  );
  const amountDue = totalRequested - surplusFromPrevious;

  const updateLine = (idx: number, field: keyof LineItemForm, value: string) => {
    setLineItems((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };
      return updated;
    });
  };

  const addLine = () => {
    setLineItems((prev) => [...prev, emptyLine(prev.length)]);
  };

  const removeLine = (idx: number) => {
    setLineItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = () => {
    if (!budgetId || !currency || !requisitionDate) {
      setError('Budget, date, and currency are required.');
      return;
    }

    const payload = {
      budgetId: parseInt(budgetId),
      requisitionDate,
      periodStart: periodStart || undefined,
      periodEnd: periodEnd || undefined,
      currency,
      lineItems: lineItems
        .filter((li) => li.accountCode && li.description && li.requestedAmount)
        .map((li, idx) => ({
          ...(li.id ? { id: li.id } : {}),
          accountCode: li.accountCode,
          description: li.description,
          requestedAmount: parseFloat(li.requestedAmount),
          sortOrder: li.sortOrder ?? idx,
        })),
    };

    setSaving(true);
    setError(null);

    const onSuccess = (data: any) => {
      toast.success(isEdit ? 'Requisition updated.' : 'Requisition created.');
      setSaving(false);
      navigate(`/finance/requisitions/${data.id}`);
    };
    const onError = (err: any, res: any) => {
      let readableErr
      if (res) {
        readableErr = res?.statusText + ', ' + res?.data.message;
      } else {
        readableErr = err?.message;
      }
      console.error(err); 
      setError(readableErr ?? 'Save failed');
      setSaving(false);
    };

    if (isEdit) {
      put(
        `${remoteRoutes.requisitions}/${id}`,
        {
          periodStart: payload.periodStart,
          periodEnd: payload.periodEnd,
          currency: payload.currency,
          lineItems: payload.lineItems,
        },
        onSuccess,
        onError,
      );
    } else {
      post(remoteRoutes.requisitions, payload, onSuccess, onError);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1} mb={3}>
        <IconButton onClick={() => navigate(localRoutes.requisitions)}>
          <BackIcon />
        </IconButton>
        <Typography variant="h5" fontWeight={600}>
          {isEdit ? 'Edit Requisition' : 'New Requisition'}
        </Typography>
      </Stack>

      {disbursedBlock && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Requisition <strong>{disbursedBlock.number}</strong> has been disbursed but not yet accounted for.
          Submit an accountability report for it before creating a new requisition.{' '}
          <Button
            size="small"
            variant="text"
            sx={{ p: 0, minWidth: 'auto', verticalAlign: 'baseline' }}
            onClick={() => navigate(`/finance/requisitions/${disbursedBlock.id}`)}
          >
            View requisition →
          </Button>
        </Alert>
      )}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 3, mb: 3 }} elevation={1}>
        <Typography variant="subtitle1" fontWeight={600} mb={2}>Requisition Details</Typography>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <FormControl size="small" sx={{ width: { xs: '100%', sm: 220 } }} disabled={isEdit} required>
            <InputLabel>Location</InputLabel>
            <Select
              value={selectedLocationId}
              label="Location"
              onChange={(e) => {
                setSelectedLocationId(e.target.value);
                setBudgetId('');
              }}
            >
              {locations.map((loc) => (
                <MenuItem key={loc.id} value={String(loc.id)}>{loc.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ width: { xs: '100%', sm: 240 } }} disabled={isEdit || !selectedLocationId} required>
            <InputLabel>Budget</InputLabel>
            <Select
              value={budgetId}
              label="Budget"
              onChange={(e) => {
                setBudgetId(e.target.value);
                const b = approvedBudgets.find((x) => String(x.id) === e.target.value);
                if (b) setCurrency(b.currency);
              }}
            >
              {budgetsForLocation.length === 0
                ? <MenuItem value="" disabled><em>No approved budget for this location</em></MenuItem>
                : budgetsForLocation.map((b) => (
                    <MenuItem key={b.id} value={String(b.id)}>FY{b.fiscalYear}</MenuItem>
                  ))
              }
            </Select>
          </FormControl>
          <TextField
            label="Requisition Date"
            value={requisitionDate}
            onChange={(e) => setRequisitionDate(e.target.value)}
            type="date"
            size="small"
            required
            InputLabelProps={{ shrink: true }}
            sx={{ width: { xs: '100%', sm: 180 } }}
          />
          <TextField
            label="Period Start"
            value={periodStart}
            onChange={(e) => setPeriodStart(e.target.value)}
            type="date"
            size="small"
            InputLabelProps={{ shrink: true }}
            sx={{ width: { xs: '100%', sm: 180 } }}
          />
          <TextField
            label="Period End"
            value={periodEnd}
            onChange={(e) => setPeriodEnd(e.target.value)}
            type="date"
            size="small"
            InputLabelProps={{ shrink: true }}
            sx={{ width: { xs: '100%', sm: 180 } }}
          />
          <TextField
            label="Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            size="small"
            required
            sx={{ width: { xs: '100%', sm: 120 } }}
          />
        </Stack>

        {/* Summary row */}
        <Stack direction="row" spacing={3} mt={3} flexWrap="wrap" useFlexGap>
          <Box>
            <Typography variant="caption" color="text.secondary">Surplus from Previous</Typography>
            <Typography variant="body1" fontWeight={600} color="text.secondary">
              {fmt(surplusFromPrevious, currency)}
            </Typography>
            <Typography variant="caption" color="text.disabled">(auto-populated from accountability)</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">Total Requested</Typography>
            <Typography variant="body1" fontWeight={600}>{fmt(totalRequested, currency)}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">Amount Due</Typography>
            <Typography variant="body1" fontWeight={700} color={amountDue > 0 ? 'primary.main' : 'text.secondary'}>
              {fmt(amountDue, currency)}
            </Typography>
          </Box>
        </Stack>
      </Paper>

      <Paper sx={{ p: 3 }} elevation={1}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="subtitle1" fontWeight={600}>Line Items</Typography>
          <Button size="small" startIcon={<AddIcon />} onClick={addLine}>
            Add Line
          </Button>
        </Stack>

        {isMobile ? (
          <>
            {lineItems.map((li, idx) => (
              <Card key={idx} variant="outlined" sx={{ mb: 2 }}>
                <CardContent>
                  <Stack spacing={1.5}>
                    <FormControl size="small" fullWidth>
                      <InputLabel>Account Code</InputLabel>
                      <Select
                        value={li.accountCode}
                        label="Account Code"
                        onChange={(e) => updateLine(idx, 'accountCode', e.target.value)}
                        displayEmpty
                      >
                        <MenuItem value=""><em>Select…</em></MenuItem>
                        {coa.map((a) => (
                          <MenuItem key={a.code} value={a.code}>{a.code} — {a.name}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <TextField
                      label="Description"
                      size="small"
                      fullWidth
                      value={li.description}
                      onChange={(e) => updateLine(idx, 'description', e.target.value)}
                    />
                    <TextField
                      label="Requested Amount"
                      size="small"
                      type="number"
                      required
                      fullWidth
                      value={li.requestedAmount}
                      onChange={(e) => updateLine(idx, 'requestedAmount', e.target.value)}
                      inputProps={{ min: 0 }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Typography variant="caption" color="text.secondary">{currency}</Typography>
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Stack>
                  <Box display="flex" justifyContent="flex-end" mt={1}>
                    <Tooltip title="Remove line">
                      <IconButton size="small" onClick={() => removeLine(idx)} color="error">
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </CardContent>
              </Card>
            ))}
            {lineItems.length > 0 && (
              <Box display="flex" justifyContent="space-between" alignItems="center" px={1} mb={2}>
                <Typography variant="subtitle2" color="text.secondary">Total</Typography>
                <Typography variant="subtitle2" fontWeight={700}>{fmt(totalRequested, currency)}</Typography>
              </Box>
            )}
          </>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ minWidth: 200 }}>Account Code</TableCell>
                  <TableCell sx={{ minWidth: 240 }}>Description</TableCell>
                  <TableCell sx={{ minWidth: 160 }} align="right">Requested Amount</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {lineItems.map((li, idx) => (
                  <TableRow key={idx}>
                    <TableCell>
                      <FormControl size="small" fullWidth>
                        <Select
                          value={li.accountCode}
                          onChange={(e) => updateLine(idx, 'accountCode', e.target.value)}
                          displayEmpty
                        >
                          <MenuItem value=""><em>Select…</em></MenuItem>
                          {coa.map((a) => (
                            <MenuItem key={a.code} value={a.code}>
                              {a.code} — {a.name}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        fullWidth
                        value={li.description}
                        onChange={(e) => updateLine(idx, 'description', e.target.value)}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        type="number"
                        required
                        value={li.requestedAmount}
                        onChange={(e) => updateLine(idx, 'requestedAmount', e.target.value)}
                        inputProps={{ min: 0 }}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Typography variant="caption" color="text.secondary">{currency}</Typography>
                            </InputAdornment>
                          ),
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Tooltip title="Remove line">
                        <IconButton size="small" onClick={() => removeLine(idx)} color="error">
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
                {lineItems.length > 0 && (
                  <TableRow>
                    <TableCell colSpan={2} align="right" sx={{ fontWeight: 600 }}>Total</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {fmt(totalRequested, currency)}
                    </TableCell>
                    <TableCell />
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <Box mt={3} display="flex" justifyContent="flex-end">
          <Button
            variant="contained"
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
            onClick={handleSave}
            disabled={saving || !!disbursedBlock}
          >
            {isEdit ? 'Save Changes' : 'Create Requisition'}
          </Button>
        </Box>
      </Paper>
    </Container>
  );
}
