import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  FormControl,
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
  Typography,
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { get } from '../../../utils/ajax';
import { remoteRoutes, localRoutes } from '../../../data/constants';

type BudgetStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'CLOSED';

interface Budget {
  id: number;
  groupId: number;
  groupName: string | null;
  fiscalYear: number;
  fiscalYearStartMonth: number;
  currency: string;
  status: BudgetStatus;
}

const STATUS_COLORS: Record<BudgetStatus, 'default' | 'warning' | 'info' | 'error'> = {
  DRAFT: 'default',
  SUBMITTED: 'warning',
  APPROVED: 'info',
  CLOSED: 'error',
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function BudgetList() {
  const navigate = useNavigate();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fiscalYear, setFiscalYear] = useState('');
  const [status, setStatus] = useState('');

  const load = () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (fiscalYear) params.set('fiscalYear', fiscalYear);
    if (status) params.set('status', status);
    get(
      `${remoteRoutes.budgets}?${params.toString()}`,
      (data: Budget[]) => {
        setBudgets(data);
        setLoading(false);
      },
      (err: any, res: any) => {
        const readableErr = res
          ? `${res?.statusText}, ${res?.data?.message}`
          : err?.message;
        setError(readableErr ?? 'Failed to load budgets');
        setLoading(false);
      },
    );
  };

  useEffect(() => {
    load();
  }, [fiscalYear, status]);

  const fiscalYears = useMemo(() => {
    const years = [...new Set(budgets.map((b) => b.fiscalYear))].sort(
      (a, b) => b - a,
    );
    return years;
  }, [budgets]);

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5" fontWeight={600}>Budgets</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate(localRoutes.budgetNew)}
        >
          New Budget
        </Button>
      </Stack>

      <Stack direction="row" spacing={2} mb={3} flexWrap="wrap" useFlexGap>
        <FormControl size="small" sx={{ width: { xs: '100%', sm: 160 } }}>
          <InputLabel>Fiscal Year</InputLabel>
          <Select
            value={fiscalYear}
            label="Fiscal Year"
            onChange={(e) => setFiscalYear(e.target.value)}
          >
            <MenuItem value="">All years</MenuItem>
            {fiscalYears.map((y) => (
              <MenuItem key={y} value={String(y)}>{y}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ width: { xs: '100%', sm: 160 } }}>
          <InputLabel>Status</InputLabel>
          <Select value={status} label="Status" onChange={(e) => setStatus(e.target.value)}>
            <MenuItem value="">All</MenuItem>
            {(['DRAFT', 'SUBMITTED', 'APPROVED', 'CLOSED'] as BudgetStatus[]).map((s) => (
              <MenuItem key={s} value={s}>{s}</MenuItem>
            ))}
          </Select>
        </FormControl>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper} elevation={1}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Location</TableCell>
                <TableCell>Fiscal Year</TableCell>
                <TableCell>Starts</TableCell>
                <TableCell>Currency</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {budgets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ color: 'text.secondary', py: 4 }}>
                    No budgets found.
                  </TableCell>
                </TableRow>
              ) : (
                budgets.map((b) => (
                  <TableRow
                    key={b.id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/finance/budgets/${b.id}`)}
                  >
                    <TableCell>{b.groupName ?? `Group ${b.groupId}`}</TableCell>
                    <TableCell>{b.fiscalYear}</TableCell>
                    <TableCell>{MONTH_NAMES[b.fiscalYearStartMonth - 1]}</TableCell>
                    <TableCell>{b.currency}</TableCell>
                    <TableCell>
                      <Chip
                        label={b.status}
                        color={STATUS_COLORS[b.status] ?? 'default'}
                        size="small"
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Container>
  );
}
