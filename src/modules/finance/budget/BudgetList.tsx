import { useEffect, useState } from 'react';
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
  TextField,
  Typography,
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { get } from '../../../utils/ajax';
import { remoteRoutes, localRoutes } from '../../../data/constants';

type BudgetStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'ACTIVE' | 'CLOSED';

interface Budget {
  id: number;
  groupId: number;
  fiscalYear: number;
  fiscalYearStartMonth: number;
  currency: string;
  status: BudgetStatus;
}

const STATUS_COLORS: Record<BudgetStatus, 'default' | 'warning' | 'info' | 'success' | 'error'> = {
  DRAFT: 'default',
  SUBMITTED: 'warning',
  APPROVED: 'info',
  ACTIVE: 'success',
  CLOSED: 'error',
};

const CURRENT_YEAR = new Date().getFullYear();

export default function BudgetList() {
  const navigate = useNavigate();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [groupId, setGroupId] = useState('');
  const [fiscalYear, setFiscalYear] = useState(String(CURRENT_YEAR));
  const [status, setStatus] = useState('');

  const load = () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (groupId) params.set('groupId', groupId);
    if (fiscalYear) params.set('fiscalYear', fiscalYear);
    if (status) params.set('status', status);
    get(
      `${remoteRoutes.budgets}?${params.toString()}`,
      (data: Budget[]) => {
        setBudgets(data);
        setLoading(false);
      },
      (err: any, res: any) => {
        let readableErr
        if (res) {
          readableErr = res?.statusText + ', ' + res?.data.message;
        } else {
          readableErr = err?.message;
        }
        console.error(err?.message);
        setError(readableErr ?? err?.message ?? 'Failed to load budgets');
        setLoading(false);
      },
    );
  };

  useEffect(() => {
    load();
  }, [groupId, fiscalYear, status]);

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
        <TextField
          label="Location ID"
          size="small"
          value={groupId}
          onChange={(e) => setGroupId(e.target.value)}
          type="number"
          sx={{ width: { xs: '100%', sm: 160 } }}
        />
        <TextField
          label="Fiscal Year"
          size="small"
          value={fiscalYear}
          onChange={(e) => setFiscalYear(e.target.value)}
          type="number"
          sx={{ width: { xs: '100%', sm: 140 } }}
        />
        <FormControl size="small" sx={{ width: { xs: '100%', sm: 160 } }}>
          <InputLabel>Status</InputLabel>
          <Select value={status} label="Status" onChange={(e) => setStatus(e.target.value)}>
            <MenuItem value="">All</MenuItem>
            {(['DRAFT', 'SUBMITTED', 'APPROVED', 'ACTIVE', 'CLOSED'] as BudgetStatus[]).map((s) => (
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
                <TableCell>ID</TableCell>
                <TableCell>Location (Group)</TableCell>
                <TableCell>Fiscal Year</TableCell>
                <TableCell>Start Month</TableCell>
                <TableCell>Currency</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {budgets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ color: 'text.secondary', py: 4 }}>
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
                    <TableCell>{b.id}</TableCell>
                    <TableCell>{b.groupId}</TableCell>
                    <TableCell>{b.fiscalYear}</TableCell>
                    <TableCell>{b.fiscalYearStartMonth}</TableCell>
                    <TableCell>{b.currency}</TableCell>
                    <TableCell>
                      <Chip
                        label={b.status}
                        color={STATUS_COLORS[b.status]}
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
