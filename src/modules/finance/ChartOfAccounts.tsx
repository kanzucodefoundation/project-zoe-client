import { useState, useEffect } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  ToggleOff as ToggleOffIcon,
  ToggleOn as ToggleOnIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { get, patch, post,put } from '../../utils/ajax';
import { remoteRoutes } from '../../data/constants';

type CoaType = 'ASSET' | 'INCOME' | 'EXPENSE' | 'LIABILITY';

interface ChartOfAccount {
  id: number;
  code: string;
  name: string;
  description?: string;
  type: CoaType;
  parentCode?: string;
  isActive: boolean;
}

const TYPE_COLORS: Record<CoaType, 'primary' | 'success' | 'warning' | 'default'> = {
  ASSET: 'primary',
  INCOME: 'success',
  EXPENSE: 'warning',
  LIABILITY: 'default',
};

const EMPTY_FORM = {
  id: 0,
  code: '',
  name: '',
  description: '',
  type: 'EXPENSE' as CoaType,
  parentCode: '',
  isActive: true,
};

const ChartOfAccounts = () => {
  const [accounts, setAccounts] = useState<ChartOfAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<CoaType | ''>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [isEdit, setIsEdit] = useState(false);

  const load = () => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (search) params.query = search;
    if (typeFilter) params.type = typeFilter;
    get(
      `${remoteRoutes.chartOfAccounts}?${new URLSearchParams(params)}`,
      (data: ChartOfAccount[]) => {
        setAccounts(data);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(err?.message ?? 'Failed to load accounts'),
        setLoading(false);
      }
    );
  };

  useEffect(() => {
    load();
  }, [search, typeFilter]);

  const openCreate = () => {
    setForm({ ...EMPTY_FORM });
    setIsEdit(false);
    setDialogOpen(true);
  };

  const openEdit = (account: ChartOfAccount) => {
    setForm({
      id: account.id,
      code: account.code,
      name: account.name,
      description: account.description ?? '',
      type: account.type,
      parentCode: account.parentCode ?? '',
      isActive: account.isActive,
    });
    setIsEdit(true);
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.code || !form.name || !form.type) {
      toast.error('Code, name, and type are required');
      return;
    }
    setSaving(true);
    const payload = {
      ...(isEdit ? { id: form.id } : {}),
      code: form.code,
      name: form.name,
      description: form.description || undefined,
      type: form.type,
      parentCode: form.parentCode || undefined,
      isActive: form.isActive,
    };
    const action = isEdit ? put : post;
    action(
      remoteRoutes.chartOfAccounts,
      payload,
      () => {
        toast.success(isEdit ? 'Account updated' : 'Account created');
        setDialogOpen(false);
        load();
        setSaving(false);
      },
      (err) => {
        toast.error(err?.message ?? 'Save failed'),
          setSaving(false);
      }
    );
  };

  const toggleActive = (account: ChartOfAccount) => {
    patch(
      `${remoteRoutes.chartOfAccounts}/${account.id}/toggle-active`,
      {},
      () => {
        toast.success(account.isActive ? 'Account deactivated' : 'Account activated');
        load();
      },
      (err) => toast.error(err?.message ?? 'Failed to toggle'),
    );
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">Chart of Accounts</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          Add Account
        </Button>
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={2}>
        <TextField
          size="small"
          placeholder="Search code or name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ minWidth: 240 }}
        />
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Type</InputLabel>
          <Select
            value={typeFilter}
            label="Type"
            onChange={(e) => setTypeFilter(e.target.value as CoaType | '')}
          >
            <MenuItem value="">All types</MenuItem>
            <MenuItem value="ASSET">Asset</MenuItem>
            <MenuItem value="INCOME">Income</MenuItem>
            <MenuItem value="EXPENSE">Expense</MenuItem>
            <MenuItem value="LIABILITY">Liability</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Code</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Parent</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {accounts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    No accounts found
                  </TableCell>
                </TableRow>
              ) : (
                accounts.map((account) => (
                  <TableRow key={account.id} hover>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                      {account.code}
                    </TableCell>
                    <TableCell>{account.name}</TableCell>
                    <TableCell>
                      <Chip
                        label={account.type}
                        size="small"
                        color={TYPE_COLORS[account.type]}
                      />
                    </TableCell>
                    <TableCell sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>
                      {account.parentCode ?? '—'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={account.isActive ? 'Active' : 'Inactive'}
                        size="small"
                        color={account.isActive ? 'success' : 'default'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Edit">
                        <IconButton size="small" onClick={() => openEdit(account)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={account.isActive ? 'Deactivate' : 'Activate'}>
                        <IconButton size="small" onClick={() => toggleActive(account)}>
                          {account.isActive ? (
                            <ToggleOnIcon fontSize="small" color="success" />
                          ) : (
                            <ToggleOffIcon fontSize="small" color="disabled" />
                          )}
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{isEdit ? 'Edit Account' : 'New Account'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <TextField
              label="Code"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              disabled={isEdit}
              required
              inputProps={{ style: { fontFamily: 'monospace' } }}
            />
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <FormControl required>
              <InputLabel>Type</InputLabel>
              <Select
                value={form.type}
                label="Type"
                onChange={(e) => setForm({ ...form, type: e.target.value as CoaType })}
              >
                <MenuItem value="ASSET">Asset</MenuItem>
                <MenuItem value="INCOME">Income</MenuItem>
                <MenuItem value="EXPENSE">Expense</MenuItem>
                <MenuItem value="LIABILITY">Liability</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="Parent Code"
              value={form.parentCode}
              onChange={(e) => setForm({ ...form, parentCode: e.target.value })}
              placeholder="e.g. E100"
              inputProps={{ style: { fontFamily: 'monospace' } }}
            />
            <TextField
              label="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              multiline
              rows={2}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? <CircularProgress size={18} /> : isEdit ? 'Save' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ChartOfAccounts;
