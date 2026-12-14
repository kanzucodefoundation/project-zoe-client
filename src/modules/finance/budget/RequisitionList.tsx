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
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { get } from '../../../utils/ajax';
import { remoteRoutes, localRoutes } from '../../../data/constants';

type RequisitionStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'DISBURSED' | 'CLOSED';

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
}

const STATUS_COLORS: Record<RequisitionStatus, 'default' | 'warning' | 'info' | 'success' | 'error' | 'primary'> = {
  DRAFT: 'default',
  SUBMITTED: 'warning',
  APPROVED: 'info',
  DISBURSED: 'success',
  CLOSED: 'error',
};

const CURRENT_YEAR = new Date().getFullYear();

const fmt = (n: number, currency: string) =>
  new Intl.NumberFormat('en-UG', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(n));

export default function RequisitionList() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [requisitions, setRequisitions] = useState<FundRequisition[]>([]);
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
      `${remoteRoutes.requisitions}?${params.toString()}`,
      (data: FundRequisition[]) => {
        setRequisitions(data);
        setLoading(false);
      },
      (err: any) => {
        setError(err?.message ?? 'Failed to load requisitions');
        setLoading(false);
      },
    );
  };

  useEffect(() => {
    load();
  }, [groupId, fiscalYear, status]);

  const disbursedReqs = requisitions.filter((r) => r.status === 'DISBURSED');
  const showDisbursedWarning = !!groupId && disbursedReqs.length > 0;

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={{ xs: 1.5, sm: 0 }}
        mb={2}
      >
        <Typography variant="h5" fontWeight={600}>Fund Requisitions</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate(localRoutes.requisitionNew)}
          disabled={showDisbursedWarning}
        >
          New Requisition
        </Button>
      </Stack>

      {showDisbursedWarning && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {disbursedReqs.length === 1
            ? <>Requisition <strong>{disbursedReqs[0].requisitionNumber}</strong> has been disbursed but not yet accounted for.</>
            : <>{disbursedReqs.length} requisitions are disbursed but not yet accounted for.</>
          }{' '}
          Submit accountability reports before creating a new requisition.
        </Alert>
      )}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={3} flexWrap="wrap" useFlexGap>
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
            {(['DRAFT', 'SUBMITTED', 'APPROVED', 'DISBURSED', 'CLOSED'] as RequisitionStatus[]).map((s) => (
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
      ) : isMobile ? (
        <Stack spacing={1.5}>
          {requisitions.length === 0 ? (
            <Typography color="text.secondary" align="center" py={4}>
              No requisitions found.
            </Typography>
          ) : (
            requisitions.map((r) => (
              <Paper
                key={r.id}
                elevation={1}
                sx={{ p: 2, cursor: 'pointer' }}
                onClick={() => navigate(`/finance/requisitions/${r.id}`)}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Typography fontWeight={600} sx={{ minWidth: 0, wordBreak: 'break-word' }}>
                    {r.requisitionNumber}
                  </Typography>
                  <Chip label={r.status} color={STATUS_COLORS[r.status]} size="small" />
                </Stack>
                <Typography variant="body2" color="text.secondary" mt={0.5}>
                  Location {r.groupId} · FY {r.fiscalYear} · {r.requisitionDate}
                </Typography>
                {r.periodStart && (
                  <Typography variant="body2" color="text.secondary">
                    {r.periodEnd ? `${r.periodStart} → ${r.periodEnd}` : r.periodStart}
                  </Typography>
                )}
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', columnGap: 1, mt: 1.5 }}>
                  {([
                    ['Requested', r.totalRequested],
                    ['Surplus', r.surplusFromPrevious],
                    ['Due', r.amountDue],
                  ] as const).map(([label, v]) => (
                    <Box key={label}>
                      <Typography variant="caption" color="text.secondary" display="block">{label}</Typography>
                      <Typography variant="body2" fontWeight={600} sx={{ wordBreak: 'break-word' }}>
                        {fmt(v, r.currency)}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Paper>
            ))
          )}
        </Stack>
      ) : (
        <TableContainer component={Paper} elevation={1}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Req #</TableCell>
                <TableCell>Location</TableCell>
                <TableCell>FY</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Period</TableCell>
                <TableCell align="right">Total Requested</TableCell>
                <TableCell align="right">Surplus (Prev)</TableCell>
                <TableCell align="right">Amount Due</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {requisitions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ color: 'text.secondary', py: 4 }}>
                    No requisitions found.
                  </TableCell>
                </TableRow>
              ) : (
                requisitions.map((r) => (
                  <TableRow
                    key={r.id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/finance/requisitions/${r.id}`)}
                  >
                    <TableCell sx={{ fontWeight: 600 }}>{r.requisitionNumber}</TableCell>
                    <TableCell>{r.groupId}</TableCell>
                    <TableCell>{r.fiscalYear}</TableCell>
                    <TableCell>{r.requisitionDate}</TableCell>
                    <TableCell>
                      {r.periodStart && r.periodEnd
                        ? `${r.periodStart} → ${r.periodEnd}`
                        : r.periodStart ?? '—'}
                    </TableCell>
                    <TableCell align="right">{fmt(r.totalRequested, r.currency)}</TableCell>
                    <TableCell align="right">{fmt(r.surplusFromPrevious, r.currency)}</TableCell>
                    <TableCell align="right">{fmt(r.amountDue, r.currency)}</TableCell>
                    <TableCell>
                      <Chip
                        label={r.status}
                        color={STATUS_COLORS[r.status]}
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
