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
import { get } from '../../../utils/ajax';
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

interface FundAccountability {
  id: number;
  requisitionId: number;
  groupId: number;
  amountReceived: number;
  additionalFundsReceived: number;
  closingBalance: number;
  status: AccountabilityStatus;
}

const fmt = (n: number) =>
  new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency: 'UGX',
    maximumFractionDigits: 0,
  }).format(Number(n));

export default function AccountabilityList() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [items, setItems] = useState<FundAccountability[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [groupId, setGroupId] = useState('');
  const [status, setStatus] = useState('');

  const load = () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (groupId) params.set('groupId', groupId);
    if (status) params.set('status', status);
    get(
      `${remoteRoutes.accountabilities}?${params.toString()}`,
      (data: FundAccountability[]) => {
        setItems(data);
        setLoading(false);
      },
      (err: any, res: any) => {
        let readableErr
        if (res) {
          readableErr = res?.statusText + ', ' + res?.data.message;
        } else {
          readableErr = err?.message;
        }
        console.error(err);
        setError(readableErr ?? 'Failed to load accountabilities');
        setLoading(false);
      },
    );
  };

  useEffect(() => {
    load();
  }, [groupId, status]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={2}
      >
        <Typography variant="h5" fontWeight={600}>
          Fund Accountabilities
        </Typography>
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={3} flexWrap="wrap" useFlexGap>
        <TextField
          label="Location ID"
          size="small"
          value={groupId}
          onChange={(e) => setGroupId(e.target.value)}
          type="number"
          sx={{ width: { xs: '100%', sm: 160 } }}
        />
        <FormControl size="small" sx={{ width: { xs: '100%', sm: 160 } }}>
          <InputLabel>Status</InputLabel>
          <Select
            value={status}
            label="Status"
            onChange={(e) => setStatus(e.target.value)}
          >
            <MenuItem value="">All</MenuItem>
            {(['DRAFT', 'SUBMITTED', 'APPROVED'] as AccountabilityStatus[]).map(
              (s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              ),
            )}
          </Select>
        </FormControl>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      ) : isMobile ? (
        <Stack spacing={1.5}>
          {items.length === 0 ? (
            <Typography color="text.secondary" align="center" py={4}>
              No accountabilities found.
            </Typography>
          ) : (
            items.map((a) => (
              <Paper
                key={a.id}
                elevation={1}
                sx={{ p: 2, cursor: 'pointer' }}
                onClick={() => navigate(`/finance/accountabilities/${a.id}`)}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Typography fontWeight={600}>#{a.id}</Typography>
                  <Chip label={a.status} color={STATUS_COLORS[a.status]} size="small" />
                </Stack>
                <Stack direction="row" alignItems="center" justifyContent="space-between" mt={0.5}>
                  <Typography variant="body2" color="text.secondary">
                    Location {a.groupId}
                  </Typography>
                  <Button
                    size="small"
                    variant="text"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/finance/requisitions/${a.requisitionId}`);
                    }}
                  >
                    Req #{a.requisitionId}
                  </Button>
                </Stack>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', columnGap: 1, mt: 1 }}>
                  {([
                    ['Received', a.amountReceived],
                    ['Additional', a.additionalFundsReceived],
                    ['Closing', a.closingBalance],
                  ] as const).map(([label, v]) => (
                    <Box key={label}>
                      <Typography variant="caption" color="text.secondary" display="block">{label}</Typography>
                      <Typography variant="body2" fontWeight={600} sx={{ wordBreak: 'break-word' }}>
                        {fmt(v)}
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
                <TableCell>ID</TableCell>
                <TableCell>Requisition #</TableCell>
                <TableCell>Location</TableCell>
                <TableCell align="right">Amount Received</TableCell>
                <TableCell align="right">Additional Funds</TableCell>
                <TableCell align="right">Closing Balance</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    align="center"
                    sx={{ color: 'text.secondary', py: 4 }}
                  >
                    No accountabilities found.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((a) => (
                  <TableRow
                    key={a.id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() =>
                      navigate(`/finance/accountabilities/${a.id}`)
                    }
                  >
                    <TableCell sx={{ fontWeight: 600 }}>#{a.id}</TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        variant="text"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/finance/requisitions/${a.requisitionId}`);
                        }}
                      >
                        Req #{a.requisitionId}
                      </Button>
                    </TableCell>
                    <TableCell>{a.groupId}</TableCell>
                    <TableCell align="right">
                      {fmt(a.amountReceived)}
                    </TableCell>
                    <TableCell align="right">
                      {fmt(a.additionalFundsReceived)}
                    </TableCell>
                    <TableCell align="right">
                      {fmt(a.closingBalance)}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={a.status}
                        color={STATUS_COLORS[a.status]}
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
