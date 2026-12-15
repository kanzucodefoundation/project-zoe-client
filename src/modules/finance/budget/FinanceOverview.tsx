import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { get } from '../../../utils/ajax';
import { remoteRoutes } from '../../../data/constants';

// ---- Types ----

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

interface GroupOverviewRow {
  groupId: number;
  groupName: string;
  budget: number;
  disbursed: number;
  accounted: number;
  variance: number;
  openAdvances: number;
  oldestOpenAdvanceDays: number | null;
  pendingMyAction: number;
}

interface GroupOverviewTotals {
  budget: number;
  disbursed: number;
  accounted: number;
  variance: number;
  openAdvances: number;
  oldestOpenAdvanceDays: number | null;
  pendingMyAction: number;
}

interface GroupOverviewResult {
  groupId: number;
  groupName: string;
  isLeaf: boolean;
  rows: GroupOverviewRow[];
  leafRequisitions?: FundRequisition[];
  totals: GroupOverviewTotals;
}

interface PendingActionItem {
  entityType: 'BUDGET' | 'REQUISITION' | 'ACCOUNTABILITY';
  entityId: number;
  entityRef: string;
  groupId: number;
  groupName: string;
  currentStatus: string;
  daysWaiting: number;
}

interface PendingMyActionResult {
  budgets: PendingActionItem[];
  requisitions: PendingActionItem[];
  accountabilities: PendingActionItem[];
  total: number;
}

// ---- Helpers ----

const fmt = (n: number, currency = 'UGX') =>
  new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(n));

const REQ_STATUS_COLORS: Record<
  RequisitionStatus,
  'default' | 'warning' | 'info' | 'success' | 'error' | 'primary'
> = {
  DRAFT: 'default',
  SUBMITTED: 'warning',
  APPROVED: 'info',
  DISBURSED: 'success',
  CLOSED: 'error',
};

function useIsMobile() {
  const theme = useTheme();
  return useMediaQuery(theme.breakpoints.down('sm'));
}

// ---- Pending My Action section ----

function PendingMyActionSection() {
  const navigate = useNavigate();
  const [data, setData] = useState<PendingMyActionResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    get(
      remoteRoutes.pendingMyAction,
      (d: PendingMyActionResult) => {
        setData(d);
        setLoading(false);
      },
      () => setLoading(false),
    );
  }, []);

  if (loading || !data || data.total === 0) return null;

  const tabs: Array<{ label: string; items: PendingActionItem[]; path: (id: number) => string }> = [
    {
      label: `Budgets (${data.budgets.length})`,
      items: data.budgets,
      path: (id: number) => `/finance/budgets/${id}`,
    },
    {
      label: `Requisitions (${data.requisitions.length})`,
      items: data.requisitions,
      path: (id: number) => `/finance/requisitions/${id}`,
    },
    {
      label: `Accountabilities (${data.accountabilities.length})`,
      items: data.accountabilities,
      path: (id: number) => `/finance/accountabilities/${id}`,
    },
  ].filter((t) => t.items.length > 0);

  const activeTab = tabs[tab] ?? tabs[0];

  return (
    <Paper elevation={2} sx={{ mb: 3, overflow: 'hidden' }}>
      <Box sx={{ px: 2, pt: 2, pb: 1 }}>
        <Typography variant="subtitle1" fontWeight={600} color="warning.dark">
          Pending My Action ({data.total})
        </Typography>
      </Box>
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        sx={{ borderBottom: 1, borderColor: 'divider', px: { xs: 0, sm: 2 } }}
        textColor="primary"
        indicatorColor="primary"
      >
        {tabs.map((t, i) => (
          <Tab key={i} label={t.label} />
        ))}
      </Tabs>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Ref</TableCell>
              <TableCell>Group</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Waiting</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {activeTab.items.map((item) => (
              <TableRow
                key={`${item.entityType}-${item.entityId}`}
                hover
                sx={{ cursor: 'pointer' }}
                onClick={() => navigate(activeTab.path(item.entityId))}
              >
                <TableCell sx={{ fontWeight: 600 }}>{item.entityRef}</TableCell>
                <TableCell>{item.groupName}</TableCell>
                <TableCell>
                  <Chip label={item.currentStatus} size="small" color="warning" />
                </TableCell>
                <TableCell align="right">
                  <Typography variant="body2" color={item.daysWaiting > 7 ? 'error' : 'text.secondary'}>
                    {item.daysWaiting}d
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}

// ---- Totals summary row ----

function TotalsBar({ totals }: { totals: GroupOverviewTotals }) {
  const varianceColor = totals.variance >= 0 ? 'success.main' : 'error.main';
  return (
    <Paper
      elevation={0}
      sx={{
        mb: 1,
        px: { xs: 1.5, sm: 2 },
        py: 1.5,
        border: '1px solid',
        borderColor: 'grey.200',
        borderRadius: 1,
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(auto-fit, minmax(120px, max-content))' },
          columnGap: 3,
          rowGap: 1.5,
          alignItems: 'center',
        }}
      >
        <Box>
          <Typography variant="caption" color="text.secondary">Budget</Typography>
          <Typography variant="body2" fontWeight={600}>{fmt(totals.budget)}</Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">Disbursed</Typography>
          <Typography variant="body2" fontWeight={600}>{fmt(totals.disbursed)}</Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">Accounted</Typography>
          <Typography variant="body2" fontWeight={600}>{fmt(totals.accounted)}</Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">Variance</Typography>
          <Typography variant="body2" fontWeight={600} color={varianceColor}>
            {fmt(totals.variance)}
          </Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">Open Advances</Typography>
          <Typography variant="body2" fontWeight={600}>
            {totals.openAdvances}
            {totals.oldestOpenAdvanceDays !== null && (
              <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                (oldest: {totals.oldestOpenAdvanceDays}d)
              </Typography>
            )}
          </Typography>
        </Box>
        {totals.pendingMyAction > 0 && (
          <Box>
            <Typography variant="caption" color="text.secondary">Pending My Action</Typography>
            <Typography variant="body2" fontWeight={600} color="warning.dark">
              {totals.pendingMyAction}
            </Typography>
          </Box>
        )}
      </Box>
    </Paper>
  );
}

// ---- Drill-down table ----

function DrillDownTable({ rows, onNavigate }: { rows: GroupOverviewRow[]; onNavigate: (groupId: number) => void }) {
  const isMobile = useIsMobile();
  if (isMobile) {
    if (rows.length === 0) {
      return <Typography color="text.secondary" align="center" py={4}>No data.</Typography>;
    }
    return (
      <Stack spacing={1.5}>
        {rows.map((row) => {
          const varianceColor = row.variance >= 0 ? 'success.main' : 'error.main';
          const stats: Array<[string, React.ReactNode]> = [
            ['Budget', fmt(row.budget)],
            ['Disbursed', fmt(row.disbursed)],
            ['Accounted', fmt(row.accounted)],
            [
              'Variance',
              <Typography key="v" component="span" variant="body2" fontWeight={500} color={varianceColor}>
                {fmt(row.variance)}
              </Typography>,
            ],
            [
              'Open advances',
              row.openAdvances > 0
                ? `${row.openAdvances}${row.oldestOpenAdvanceDays !== null ? ` (${row.oldestOpenAdvanceDays}d)` : ''}`
                : '—',
            ],
          ];
          return (
            <Paper key={row.groupId} elevation={1} sx={{ p: 2, cursor: 'pointer' }} onClick={() => onNavigate(row.groupId)}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} mb={1}>
                <Typography fontWeight={600} sx={{ minWidth: 0, wordBreak: 'break-word' }}>{row.groupName}</Typography>
                {row.pendingMyAction > 0 && (
                  <Chip label={`${row.pendingMyAction} pending`} size="small" color="warning" sx={{ fontWeight: 600 }} />
                )}
              </Stack>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: 2, rowGap: 1 }}>
                {stats.map(([label, value]) => (
                  <Box key={label}>
                    <Typography variant="caption" color="text.secondary" display="block">{label}</Typography>
                    <Typography variant="body2" component="div">{value}</Typography>
                  </Box>
                ))}
              </Box>
            </Paper>
          );
        })}
      </Stack>
    );
  }
  return (
    <TableContainer component={Paper} elevation={1}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Group</TableCell>
            <TableCell align="right">Budget</TableCell>
            <TableCell align="right">Disbursed</TableCell>
            <TableCell align="right">Accounted</TableCell>
            <TableCell align="right">Variance</TableCell>
            <TableCell align="right">Open Advances</TableCell>
            <TableCell align="right">Pending</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} align="center" sx={{ color: 'text.secondary', py: 4 }}>
                No data.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => {
              const varianceColor = row.variance >= 0 ? 'success.main' : 'error.main';
              return (
                <TableRow
                  key={row.groupId}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => onNavigate(row.groupId)}
                >
                  <TableCell sx={{ fontWeight: 600 }}>{row.groupName}</TableCell>
                  <TableCell align="right">{fmt(row.budget)}</TableCell>
                  <TableCell align="right">{fmt(row.disbursed)}</TableCell>
                  <TableCell align="right">{fmt(row.accounted)}</TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" color={varianceColor} fontWeight={500}>
                      {fmt(row.variance)}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    {row.openAdvances > 0 ? (
                      row.oldestOpenAdvanceDays !== null ? (
                        <Tooltip title={`Oldest: ${row.oldestOpenAdvanceDays} days`}>
                          <span>
                            {row.openAdvances}{' '}
                            <Typography component="span" variant="caption" color="text.secondary">
                              ({row.oldestOpenAdvanceDays}d)
                            </Typography>
                          </span>
                        </Tooltip>
                      ) : (
                        row.openAdvances
                      )
                    ) : (
                      <Typography variant="body2" color="text.disabled">—</Typography>
                    )}
                  </TableCell>
                  <TableCell align="right">
                    {row.pendingMyAction > 0 ? (
                      <Chip
                        label={row.pendingMyAction}
                        size="small"
                        color="warning"
                        sx={{ fontWeight: 600, minWidth: 32 }}
                      />
                    ) : (
                      <Typography variant="body2" color="text.disabled">—</Typography>
                    )}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

// ---- Leaf requisition table ----

function LeafRequisitionTable({ requisitions }: { requisitions: FundRequisition[] }) {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  if (isMobile) {
    if (requisitions.length === 0) {
      return <Typography color="text.secondary" align="center" py={4}>No requisitions found.</Typography>;
    }
    return (
      <Stack spacing={1.5}>
        {requisitions.map((r) => (
          <Paper
            key={r.id}
            elevation={1}
            sx={{ p: 2, cursor: 'pointer' }}
            onClick={() => navigate(`/finance/requisitions/${r.id}`)}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
              <Typography fontWeight={600} sx={{ minWidth: 0, wordBreak: 'break-word' }}>{r.requisitionNumber}</Typography>
              <Chip label={r.status} color={REQ_STATUS_COLORS[r.status]} size="small" />
            </Stack>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              {r.requisitionDate}
              {r.periodStart ? ` · ${r.periodEnd ? `${r.periodStart} → ${r.periodEnd}` : r.periodStart}` : ''}
            </Typography>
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
        ))}
      </Stack>
    );
  }
  return (
    <TableContainer component={Paper} elevation={1}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Req #</TableCell>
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
              <TableCell colSpan={7} align="center" sx={{ color: 'text.secondary', py: 4 }}>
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
                    color={REQ_STATUS_COLORS[r.status]}
                    size="small"
                  />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

// ---- Main page ----

export default function FinanceOverview() {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<GroupOverviewResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!groupId) return;
    setLoading(true);
    setError(null);
    get(
      `${remoteRoutes.financeOverview}/${groupId}`,
      (data: GroupOverviewResult) => {
        setOverview(data);
        setLoading(false);
      },
      (err: any) => {
        setError(err?.message ?? 'Failed to load finance overview.');
        setLoading(false);
      },
    );
  }, [groupId]);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
      <Stack direction="row" alignItems="center" spacing={1} mb={2}>
        <IconButton onClick={() => navigate(-1)} size="small" aria-label="Back">
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5" fontWeight={600} sx={{ fontSize: { xs: '1.25rem', sm: '1.5rem' }, minWidth: 0, wordBreak: 'break-word' }}>
          {overview ? `${overview.groupName} Finance Overview` : 'Finance Overview'}
        </Typography>
      </Stack>

      {loading && (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      )}

      {error && <Alert severity="error">{error}</Alert>}

      {!loading && !error && overview && (
        <>
          <PendingMyActionSection />

          {!overview.isLeaf && (
            <>
              <TotalsBar totals={overview.totals} />
              <Divider sx={{ my: 1.5 }} />
              <DrillDownTable
                rows={overview.rows}
                onNavigate={(id) => navigate(`/finance/overview/${id}`)}
              />
            </>
          )}

          {overview.isLeaf && (
            <>
              <Typography variant="subtitle2" color="text.secondary" mb={1}>
                Requisitions
              </Typography>
              <LeafRequisitionTable
                requisitions={overview.leafRequisitions ?? []}
              />
            </>
          )}
        </>
      )}
    </Container>
  );
}
