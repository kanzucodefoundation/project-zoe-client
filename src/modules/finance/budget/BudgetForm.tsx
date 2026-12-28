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

type UnitType = 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'ANNUAL' | 'ONE_OFF';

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

interface LineItemForm {
  id?: number;
  accountCode: string;
  description: string;
  unitType: UnitType;
  quantity: string;
  unitCost: string;
  budgetedAmount: string;
  previousYearExpenditure: string;
  assumptions: string;
  expectedMonth: string;
  sortOrder: number;
}

const MONTH_NAMES = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const CURRENT_YEAR = new Date().getFullYear();

const emptyLine = (idx: number): LineItemForm => ({
  accountCode: '',
  description: '',
  unitType: 'MONTHLY',
  quantity: '',
  unitCost: '',
  budgetedAmount: '',
  previousYearExpenditure: '',
  assumptions: '',
  expectedMonth: '',
  sortOrder: idx,
});

export default function BudgetForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;

  const [groupId, setGroupId] = useState('');
  const [fiscalYear, setFiscalYear] = useState(String(CURRENT_YEAR));
  const [fiscalYearStartMonth, setFiscalYearStartMonth] = useState('1');
  const [currency, setCurrency] = useState('UGX');
  const [lineItems, setLineItems] = useState<LineItemForm[]>([emptyLine(0)]);
  const [coa, setCoa] = useState<ChartOfAccount[]>([]);
  const [locations, setLocations] = useState<LocationGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const isMobile = useMediaQuery('(max-width:600px)');

  const DRAFT_KEY = 'budget_form_draft';

  // Restore draft on mount (new budgets only)
  useEffect(() => {
    if (isEdit) return;
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const draft = JSON.parse(saved);
        if (draft.groupId) setGroupId(draft.groupId);
        if (draft.fiscalYear) setFiscalYear(draft.fiscalYear);
        if (draft.fiscalYearStartMonth) setFiscalYearStartMonth(draft.fiscalYearStartMonth);
        if (draft.currency) setCurrency(draft.currency);
        if (draft.lineItems?.length) setLineItems(draft.lineItems);
        setDraftRestored(true);
      }
    } catch {}
  }, []);

  // Auto-save draft on every change (new budgets only)
  useEffect(() => {
    if (isEdit) return;
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ groupId, fiscalYear, fiscalYearStartMonth, currency, lineItems }));
  }, [groupId, fiscalYear, fiscalYearStartMonth, currency, lineItems]);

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

    if (isEdit) {
      setLoading(true);
      get(
        `${remoteRoutes.budgets}/${id}`,
        (data: any) => {
          setGroupId(String(data.groupId));
          setFiscalYear(String(data.fiscalYear));
          setFiscalYearStartMonth(String(data.fiscalYearStartMonth));
          setCurrency(data.currency);
          const allItems: any[] = [
            ...(data.income?.lineItems ?? []),
            ...(data.expenditure?.operational?.lineItems ?? []),
            ...(data.expenditure?.capitalExpenditure?.lineItems ?? []),
          ].sort((a, b) => a.sortOrder - b.sortOrder);
          if (allItems.length) {
            setLineItems(
              allItems.map((li: any) => ({
                id: li.id,
                accountCode: li.accountCode,
                description: li.description,
                unitType: li.unitType,
                quantity: li.quantity != null ? String(li.quantity) : '',
                unitCost: li.unitCost != null ? String(li.unitCost) : '',
                budgetedAmount: String(li.budgetedAmount),
                previousYearExpenditure:
                  li.previousYearExpenditure != null ? String(li.previousYearExpenditure) : '',
                assumptions: li.assumptions ?? '',
                expectedMonth: li.expectedMonth != null ? String(li.expectedMonth) : '',
                sortOrder: li.sortOrder,
              })),
            );
          }
          setLoading(false);
        },
        (err: any) => {
          setError(err?.message ?? 'Failed to load budget');
          setLoading(false);
        },
      );
    }
  }, [id, isEdit]);

  const updateLine = (idx: number, field: keyof LineItemForm, value: string) => {
    setLineItems((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };

      if (field === 'quantity' || field === 'unitCost') {
        const q = parseFloat(updated[idx].quantity) || 0;
        const c = parseFloat(updated[idx].unitCost) || 0;
        if (q > 0 && c > 0) {
          updated[idx].budgetedAmount = String(q * c);
        }
      }

      if (field === 'unitType' && value !== 'ONE_OFF') {
        updated[idx].expectedMonth = '';
      }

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
    if (!groupId || !fiscalYear || !currency) {
      setError('Location, fiscal year, and currency are required.');
      return;
    }

    const payload = {
      groupId: parseInt(groupId),
      fiscalYear: parseInt(fiscalYear),
      fiscalYearStartMonth: parseInt(fiscalYearStartMonth),
      currency,
      lineItems: lineItems
        .filter((li) => li.accountCode && li.description && li.budgetedAmount)
        .map((li) => ({
          ...(li.id ? { id: li.id } : {}),
          accountCode: li.accountCode,
          description: li.description,
          unitType: li.unitType,
          quantity: li.quantity ? parseFloat(li.quantity) : undefined,
          unitCost: li.unitCost ? parseFloat(li.unitCost) : undefined,
          budgetedAmount: parseFloat(li.budgetedAmount),
          previousYearExpenditure: li.previousYearExpenditure
            ? parseFloat(li.previousYearExpenditure)
            : undefined,
          assumptions: li.assumptions || undefined,
          expectedMonth: li.unitType === 'ONE_OFF' && li.expectedMonth
            ? parseInt(li.expectedMonth)
            : undefined,
          sortOrder: li.sortOrder,
        })),
    };

    setSaving(true);
    setError(null);

    const onSuccess = (data: any) => {
      localStorage.removeItem(DRAFT_KEY);
      toast.success(isEdit ? 'Budget updated.' : 'Budget created.');
      setSaving(false);
      navigate(`/finance/budgets/${data.id}`);
    };
    const onError = (err: any, res: any) => {
      let readableErr
      if (res) {
        readableErr = res?.statusText + ', ' + res?.data.message;
      } else {
        readableErr = err?.message;
      }
      console.error(err?.message);
      setError(readableErr ?? 'Save failed');
      setSaving(false);
    };

    if (isEdit) {
      put(`${remoteRoutes.budgets}/${id}`, { currency: payload.currency, lineItems: payload.lineItems }, onSuccess, onError);
    } else {
      post(remoteRoutes.budgets, payload, onSuccess, onError);
    }
  };

  const previousYearLabel = fiscalYear
    ? `${Number(fiscalYear) - 1} Expenditure`
    : 'Previous Year Expenditure';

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
        <IconButton onClick={() => navigate(localRoutes.budgets)}>
          <BackIcon />
        </IconButton>
        <Typography variant="h5" fontWeight={600}>
          {isEdit ? 'Edit Budget' : 'New Budget'}
        </Typography>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {draftRestored && (
        <Alert
          severity="info"
          sx={{ mb: 2 }}
          onClose={() => {
            localStorage.removeItem(DRAFT_KEY);
            setGroupId('');
            setFiscalYear(String(CURRENT_YEAR));
            setFiscalYearStartMonth('1');
            setCurrency('UGX');
            setLineItems([emptyLine(0)]);
            setDraftRestored(false);
          }}
        >
          Your previous unsaved work has been restored. Close this banner to discard it and start fresh.
        </Alert>
      )}

      <Paper sx={{ p: 3, mb: 3 }} elevation={1}>
        <Typography variant="subtitle1" fontWeight={600} mb={2}>Budget Details</Typography>
        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
          <FormControl size="small" sx={{ width: { xs: '100%', sm: 220 } }} disabled={isEdit} required>
            <InputLabel>Location</InputLabel>
            <Select
              value={groupId}
              label="Location"
              onChange={(e) => setGroupId(e.target.value)}
            >
              {locations.map((loc) => (
                <MenuItem key={loc.id} value={String(loc.id)}>{loc.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Fiscal Year"
            value={fiscalYear}
            onChange={(e) => setFiscalYear(e.target.value)}
            type="number"
            size="small"
            disabled={isEdit}
            required
            sx={{ width: { xs: '100%', sm: 140 } }}
          />
          <FormControl size="small" sx={{ width: { xs: '100%', sm: 180 } }} disabled={isEdit}>
            <InputLabel>Start Month</InputLabel>
            <Select
              value={fiscalYearStartMonth}
              label="Start Month"
              onChange={(e) => setFiscalYearStartMonth(e.target.value)}
            >
              {MONTH_NAMES.slice(1).map((m, i) => (
                <MenuItem key={i + 1} value={String(i + 1)}>{m}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            size="small"
            required
            sx={{ width: { xs: '100%', sm: 120 } }}
          />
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
                    <FormControl size="small" fullWidth>
                      <InputLabel>Unit Type</InputLabel>
                      <Select
                        value={li.unitType}
                        label="Unit Type"
                        onChange={(e) => updateLine(idx, 'unitType', e.target.value)}
                      >
                        {(['WEEKLY', 'MONTHLY', 'QUARTERLY', 'ANNUAL', 'ONE_OFF'] as UnitType[]).map((t) => (
                          <MenuItem key={t} value={t}>{t}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <Stack direction="row" spacing={1}>
                      <TextField
                        label="Qty"
                        size="small"
                        type="number"
                        value={li.quantity}
                        onChange={(e) => updateLine(idx, 'quantity', e.target.value)}
                        inputProps={{ min: 0 }}
                        sx={{ flex: 1 }}
                      />
                      <TextField
                        label="Unit Cost"
                        size="small"
                        type="number"
                        value={li.unitCost}
                        onChange={(e) => updateLine(idx, 'unitCost', e.target.value)}
                        inputProps={{ min: 0 }}
                        sx={{ flex: 1 }}
                      />
                    </Stack>
                    <TextField
                      label="Budgeted Amount"
                      size="small"
                      type="number"
                      required
                      fullWidth
                      value={li.budgetedAmount}
                      onChange={(e) => updateLine(idx, 'budgetedAmount', e.target.value)}
                      inputProps={{ min: 0 }}
                    />
                    <TextField
                      label={previousYearLabel}
                      size="small"
                      type="number"
                      fullWidth
                      value={li.previousYearExpenditure ?? ''}
                      onChange={(e) => updateLine(idx, 'previousYearExpenditure', e.target.value)}
                      inputProps={{ min: 0 }}
                    />
                    {li.unitType === 'ONE_OFF' && (
                      <FormControl size="small" fullWidth>
                        <InputLabel>Month (One-off)</InputLabel>
                        <Select
                          value={li.expectedMonth}
                          label="Month (One-off)"
                          onChange={(e) => updateLine(idx, 'expectedMonth', e.target.value)}
                          displayEmpty
                        >
                          <MenuItem value=""><em>Select…</em></MenuItem>
                          {MONTH_NAMES.slice(1).map((m, i) => (
                            <MenuItem key={i + 1} value={String(i + 1)}>{m}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    )}
                    <TextField
                      label="Assumptions"
                      size="small"
                      fullWidth
                      value={li.assumptions}
                      onChange={(e) => updateLine(idx, 'assumptions', e.target.value)}
                      placeholder="Basis for estimate"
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
          </>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ minWidth: 180 }}>Account Code</TableCell>
                  <TableCell sx={{ minWidth: 200 }}>Description</TableCell>
                  <TableCell sx={{ minWidth: 130 }}>Unit Type</TableCell>
                  <TableCell sx={{ minWidth: 90 }}>Qty</TableCell>
                  <TableCell sx={{ minWidth: 110 }}>Unit Cost</TableCell>
                  <TableCell sx={{ minWidth: 120 }}>Budgeted Amt</TableCell>
                  <TableCell sx={{ minWidth: 130 }}>{previousYearLabel}</TableCell>
                  <TableCell sx={{ minWidth: 130 }}>Month (One-off)</TableCell>
                  <TableCell sx={{ minWidth: 180 }}>Assumptions</TableCell>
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
                      <FormControl size="small" fullWidth>
                        <Select
                          value={li.unitType}
                          onChange={(e) => updateLine(idx, 'unitType', e.target.value)}
                        >
                          {(['WEEKLY', 'MONTHLY', 'QUARTERLY', 'ANNUAL', 'ONE_OFF'] as UnitType[]).map((t) => (
                            <MenuItem key={t} value={t}>{t}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        type="number"
                        value={li.quantity}
                        onChange={(e) => updateLine(idx, 'quantity', e.target.value)}
                        inputProps={{ min: 0 }}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        type="number"
                        value={li.unitCost}
                        onChange={(e) => updateLine(idx, 'unitCost', e.target.value)}
                        inputProps={{ min: 0 }}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        type="number"
                        required
                        value={li.budgetedAmount}
                        onChange={(e) => updateLine(idx, 'budgetedAmount', e.target.value)}
                        inputProps={{ min: 0 }}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        type="number"
                        value={li.previousYearExpenditure ?? ''}
                        onChange={(e) => updateLine(idx, 'previousYearExpenditure', e.target.value)}
                        inputProps={{ min: 0 }}
                      />
                    </TableCell>
                    <TableCell>
                      {li.unitType === 'ONE_OFF' ? (
                        <FormControl size="small" fullWidth>
                          <Select
                            value={li.expectedMonth}
                            onChange={(e) => updateLine(idx, 'expectedMonth', e.target.value)}
                            displayEmpty
                          >
                            <MenuItem value=""><em>Select…</em></MenuItem>
                            {MONTH_NAMES.slice(1).map((m, i) => (
                              <MenuItem key={i + 1} value={String(i + 1)}>{m}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      ) : (
                        <Typography variant="body2" color="text.disabled">—</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        fullWidth
                        value={li.assumptions}
                        onChange={(e) => updateLine(idx, 'assumptions', e.target.value)}
                        placeholder="Basis for estimate"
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
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <Box mt={3} display="flex" justifyContent="flex-end">
          <Button
            variant="contained"
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
            onClick={handleSave}
            disabled={saving}
          >
            {isEdit ? 'Save Changes' : 'Create Budget'}
          </Button>
        </Box>
      </Paper>
    </Container>
  );
}
