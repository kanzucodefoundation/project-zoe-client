import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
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
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { Add as AddIcon, Upload as UploadIcon } from '@mui/icons-material';
import BudgetUploadModal from './BudgetUploadModal';
import { get } from '../../../utils/ajax';
import { remoteRoutes, localRoutes, appPermissions } from '../../../data/constants';
import { hasAnyCapability } from '../../../utils/permissions';
import type { RootState } from '../../../data/store';

type BudgetStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'CLOSED';
const NO_BUDGET = 'NO_BUDGET';

interface Budget {
  id: number;
  groupId: number;
  groupName: string | null;
  fiscalYear: number;
  fiscalYearStartMonth: number;
  currency: string;
  status: BudgetStatus;
}

interface GapEntry {
  groupId: number;
  groupName: string;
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

const currentYear = new Date().getFullYear();
const FISCAL_YEAR_OPTIONS = [currentYear - 1, currentYear, currentYear + 1];

export default function BudgetList() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user } = useSelector((state: RootState) => state.core);
  const canEdit = hasAnyCapability(user, [
    appPermissions.roleFinanceView,
    appPermissions.roleFinanceEdit,
    appPermissions.roleBudgetEdit,
  ]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [gaps, setGaps] = useState<GapEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fiscalYear, setFiscalYear] = useState('');
  const [status, setStatus] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);

  const isGapsMode = status === NO_BUDGET;

  const load = () => {
    setLoading(true);
    setError(null);

    if (isGapsMode) {
      if (!fiscalYear) {
        setGaps([]);
        setLoading(false);
        return;
      }
      get(
        `${remoteRoutes.budgetGaps}?fiscalYear=${fiscalYear}`,
        (data: GapEntry[]) => {
          setGaps(data);
          setLoading(false);
        },
        (err: any, res: any) => {
          setError(res ? `${res?.statusText}, ${res?.data?.message}` : err?.message);
          setLoading(false);
        },
      );
    } else {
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
          setError(res ? `${res?.statusText}, ${res?.data?.message}` : err?.message);
          setLoading(false);
        },
      );
    }
  };

  useEffect(() => {
    load();
  }, [fiscalYear, status]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={{ xs: 1.5, sm: 0 }}
        mb={2}
      >
        <Typography variant="h5" fontWeight={600}>Budgets</Typography>
        {canEdit && (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button
              variant="outlined"
              startIcon={<UploadIcon />}
              onClick={() => setUploadOpen(true)}
            >
              Upload from Sheet
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate(localRoutes.budgetNew)}
            >
              New Budget
            </Button>
          </Stack>
        )}
      </Stack>

      <BudgetUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onCreated={load}
      />

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        mb={3}
        flexWrap="wrap"
        useFlexGap
      >
        <FormControl size="small" sx={{ width: { xs: '100%', sm: 160 } }}>
          <InputLabel>Fiscal Year</InputLabel>
          <Select
            value={fiscalYear}
            label="Fiscal Year"
            onChange={(e) => setFiscalYear(e.target.value)}
          >
            <MenuItem value="">All years</MenuItem>
            {FISCAL_YEAR_OPTIONS.map((y) => (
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
            <MenuItem value={NO_BUDGET}>No Budget</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      {isGapsMode && !fiscalYear && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Select a fiscal year to see which locations have no budget.
        </Alert>
      )}

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      ) : isGapsMode && isMobile ? (
        <Stack spacing={1.5}>
          {gaps.length === 0 ? (
            <Typography color="text.secondary" align="center" py={4}>
              {fiscalYear
                ? 'All locations have a budget for this fiscal year.'
                : 'Select a fiscal year above.'}
            </Typography>
          ) : (
            gaps.map((g) => (
              <Paper key={g.groupId} elevation={1} sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Box minWidth={0}>
                    <Typography fontWeight={600} noWrap>{g.groupName}</Typography>
                    <Typography variant="body2" color="text.secondary">FY {fiscalYear}</Typography>
                  </Box>
                  <Chip label="No Budget" color="error" size="small" />
                </Stack>
                {canEdit && (
                  <Button
                    fullWidth
                    size="small"
                    variant="outlined"
                    sx={{ mt: 1.5 }}
                    onClick={() => navigate(`${localRoutes.budgetNew}?groupId=${g.groupId}`)}
                  >
                    Create
                  </Button>
                )}
              </Paper>
            ))
          )}
        </Stack>
      ) : isGapsMode ? (
        <TableContainer component={Paper} elevation={1}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Location</TableCell>
                <TableCell>Fiscal Year</TableCell>
                <TableCell>Status</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {gaps.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ color: 'text.secondary', py: 4 }}>
                    {fiscalYear
                      ? 'All locations have a budget for this fiscal year.'
                      : 'Select a fiscal year above.'}
                  </TableCell>
                </TableRow>
              ) : (
                gaps.map((g) => (
                  <TableRow key={g.groupId}>
                    <TableCell>{g.groupName}</TableCell>
                    <TableCell>{fiscalYear}</TableCell>
                    <TableCell>
                      <Chip label="No Budget" color="error" size="small" />
                    </TableCell>
                    <TableCell align="right">
                      {canEdit && (
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() =>
                            navigate(`${localRoutes.budgetNew}?groupId=${g.groupId}`)
                          }
                        >
                          Create
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      ) : isMobile ? (
        <Stack spacing={1.5}>
          {budgets.length === 0 ? (
            <Typography color="text.secondary" align="center" py={4}>
              No budgets found.
            </Typography>
          ) : (
            budgets.map((b) => (
              <Paper
                key={b.id}
                elevation={1}
                sx={{ p: 2, cursor: 'pointer' }}
                onClick={() => navigate(`/finance/budgets/${b.id}`)}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                  <Typography fontWeight={600} sx={{ minWidth: 0, wordBreak: 'break-word' }}>
                    {b.groupName ?? `Group ${b.groupId}`}
                  </Typography>
                  <Chip
                    label={b.status}
                    color={STATUS_COLORS[b.status] ?? 'default'}
                    size="small"
                  />
                </Stack>
                <Typography variant="body2" color="text.secondary" mt={0.5}>
                  FY {b.fiscalYear} · Starts {MONTH_NAMES[b.fiscalYearStartMonth - 1]} · {b.currency}
                </Typography>
              </Paper>
            ))
          )}
        </Stack>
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
