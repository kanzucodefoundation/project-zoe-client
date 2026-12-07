import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Save as SaveIcon } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { get, post } from '../../../utils/ajax';
import { remoteRoutes } from '../../../data/constants';

type EntityType = 'BUDGET' | 'REQUISITION' | 'ACCOUNTABILITY';

interface User {
  id: number;
  username: string;
  firstName?: string;
  lastName?: string;
}

interface MakerCheckerConfig {
  id: number;
  groupId: number;
  entityType: EntityType;
  reviewerUserId: number;
  approverUserId: number;
  currency: string;
}

export default function MakerCheckerConfigForm() {
  const [groupId, setGroupId] = useState('');
  const [entityType, setEntityType] = useState<EntityType>('BUDGET');
  const [reviewerUserId, setReviewerUserId] = useState('');
  const [approverUserId, setApproverUserId] = useState('');
  const [currency, setCurrency] = useState('UGX');
  const [users, setUsers] = useState<User[]>([]);
  const [existing, setExisting] = useState<MakerCheckerConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    get(
      `${remoteRoutes.users}?limit=200`,
      (data: any) => {
        const list = Array.isArray(data) ? data : data?.data ?? [];
        setUsers(list);
      },
      () => {},
    );
  }, []);

  const loadConfig = () => {
    if (!groupId || !entityType) return;
    setLoading(true);
    get(
      `${remoteRoutes.makerCheckerConfig}?groupId=${groupId}&entityType=${entityType}`,
      (data: MakerCheckerConfig | null) => {
        setExisting(data);
        if (data) {
          setReviewerUserId(String(data.reviewerUserId));
          setApproverUserId(String(data.approverUserId));
          setCurrency(data.currency);
        } else {
          setReviewerUserId('');
          setApproverUserId('');
        }
        setLoading(false);
      },
      () => setLoading(false),
    );
  };

  useEffect(() => {
    loadConfig();
  }, [groupId, entityType]);

  const handleSave = () => {
    if (!groupId || !reviewerUserId || !approverUserId || !currency) {
      setError('All fields are required.');
      return;
    }
    setSaving(true);
    setError(null);
    post(
      remoteRoutes.makerCheckerConfig,
      {
        groupId: parseInt(groupId),
        entityType,
        reviewerUserId: parseInt(reviewerUserId),
        approverUserId: parseInt(approverUserId),
        currency,
      },
      () => {
        toast.success('Approval chain saved.');
        setSaving(false);
        loadConfig();
      },
      (err: any) => {
        setError(err?.message ?? 'Save failed');
        setSaving(false);
      },
    );
  };

  const userLabel = (u: User) =>
    `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim() || u.username;

  return (
    <Container maxWidth="sm" sx={{ py: 3 }}>
      <Typography variant="h5" fontWeight={600} mb={3}>
        Approval Chain Setup
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: 3 }} elevation={1}>
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={2}>
            <TextField
              label="Location ID (Group)"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              type="number"
              size="small"
              sx={{ flex: 1 }}
            />
            <FormControl size="small" sx={{ flex: 1 }}>
              <InputLabel>Workflow Type</InputLabel>
              <Select
                value={entityType}
                label="Workflow Type"
                onChange={(e) => setEntityType(e.target.value as EntityType)}
              >
                <MenuItem value="BUDGET">Budget</MenuItem>
                <MenuItem value="REQUISITION">Requisition</MenuItem>
                <MenuItem value="ACCOUNTABILITY">Accountability</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          {loading && (
            <Box display="flex" justifyContent="center">
              <CircularProgress size={24} />
            </Box>
          )}

          {existing && (
            <Alert severity="info" sx={{ py: 0.5 }}>
              Existing config found — updating it.
            </Alert>
          )}

          <FormControl size="small" fullWidth>
            <InputLabel>Reviewer (Level 2)</InputLabel>
            <Select
              value={reviewerUserId}
              label="Reviewer (Level 2)"
              onChange={(e) => setReviewerUserId(e.target.value)}
            >
              <MenuItem value=""><em>Select…</em></MenuItem>
              {users.map((u) => (
                <MenuItem key={u.id} value={String(u.id)}>
                  {userLabel(u)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel>Approver (Level 3)</InputLabel>
            <Select
              value={approverUserId}
              label="Approver (Level 3)"
              onChange={(e) => setApproverUserId(e.target.value)}
            >
              <MenuItem value=""><em>Select…</em></MenuItem>
              {users.map((u) => (
                <MenuItem key={u.id} value={String(u.id)}>
                  {userLabel(u)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            size="small"
          />

          <Button
            variant="contained"
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
            onClick={handleSave}
            disabled={saving || !groupId}
          >
            Save Config
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
}
