import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { toast } from 'react-toastify';
import { del, get, post, serverMessage } from '../../../utils/ajax';
import { remoteRoutes } from '../../../data/constants';
import { financePermissionKeys } from '../../../data/locationPermissions';
import type { LocationRole, RoleAssignment, User } from './types';

interface GroupOption {
  id: number;
  name: string;
}

interface Props {
  user: User;
  /** Whether the user's general roles let them open the finance pages. */
  canOpenFinance: boolean;
  onClose: () => void;
}

/**
 * Gives a user roles at particular locations.
 *
 * Every request passes its own error handler: the shared one signs the user out
 * on a 403, which here only means they may not manage access at that location.
 */
const LocationAccessDialog = ({ user, canOpenFinance, onClose }: Props) => {
  const [assignments, setAssignments] = useState<RoleAssignment[]>([]);
  const [roles, setRoles] = useState<LocationRole[]>([]);
  const [groups, setGroups] = useState<GroupOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<LocationRole | null>(null);
  const [group, setGroup] = useState<GroupOption | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAssignments = useCallback(() => {
    get(
      `${remoteRoutes.roleAssignments}?userId=${user.id}`,
      (data: RoleAssignment[]) => {
        setAssignments(data ?? []);
        setLoading(false);
      },
      (err) => {
        setError(serverMessage(err, 'Could not load location access'));
        setLoading(false);
      },
    );
  }, [user.id]);

  useEffect(() => {
    fetchAssignments();
    get(
      remoteRoutes.locationRoles,
      (data: LocationRole[]) => setRoles(data ?? []),
      (err) => setError(serverMessage(err, 'Could not load location roles')),
    );
    get(
      remoteRoutes.groupsCombo,
      (data: GroupOption[]) =>
        setGroups(
          [...(data ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
        ),
      (err) => setError(serverMessage(err, 'Could not load locations')),
    );
  }, [fetchAssignments]);

  const groupName = (id: number) =>
    groups.find((option) => option.id === id)?.name ?? `Group #${id}`;

  const onFailure = (fallback: string) => (err: unknown) => {
    setError(serverMessage(err, fallback));
    setSaving(false);
  };

  const handleAssign = () => {
    if (!role || !group) return;
    setSaving(true);
    setError(null);
    post(
      remoteRoutes.roleAssignments,
      { userId: Number(user.id), roleId: role.id, groupId: group.id },
      () => {
        toast.success(`${role.name} given at ${group.name}`);
        setSaving(false);
        setRole(null);
        setGroup(null);
        fetchAssignments();
      },
      onFailure('Could not give access'),
    );
  };

  const handleRevoke = (assignment: RoleAssignment) => {
    setSaving(true);
    setError(null);
    del(
      `${remoteRoutes.roleAssignments}/${assignment.id}`,
      () => {
        toast.success('Access removed');
        setSaving(false);
        fetchAssignments();
      },
      onFailure('Could not remove access'),
    );
  };

  const needsFinancePages =
    !canOpenFinance &&
    [...assignments.map((assignment) => assignment.role), role].some((item) =>
      item?.permissions.some((permission) =>
        financePermissionKeys.includes(permission),
      ),
    );

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        Location access: {user.fullName || user.username}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          {needsFinancePages && (
            <Alert severity="warning">
              This user can't open the Finance pages yet. Edit the user and add
              a general role that includes FINANCE_VIEW or BUDGET_VIEW.
            </Alert>
          )}

          {loading ? (
            <Box textAlign="center" py={2}>
              <CircularProgress size={24} />
            </Box>
          ) : assignments.length === 0 ? (
            <Typography color="text.secondary">
              No location roles assigned.
            </Typography>
          ) : (
            <Stack divider={<Divider />}>
              {assignments.map((assignment) => (
                <Stack
                  key={assignment.id}
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  py={1}
                >
                  <Box>
                    <Typography variant="body2" fontWeight={600}>
                      {assignment.role.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {groupName(assignment.groupId)} and everything below it
                    </Typography>
                  </Box>
                  <Button
                    color="error"
                    size="small"
                    disabled={saving}
                    aria-label={`Remove ${assignment.role.name} at ${groupName(
                      assignment.groupId,
                    )}`}
                    onClick={() => handleRevoke(assignment)}
                  >
                    Remove
                  </Button>
                </Stack>
              ))}
            </Stack>
          )}

          <Typography variant="subtitle2">Give access</Typography>
          <Autocomplete
            options={roles}
            value={role}
            onChange={(_, value) => setRole(value)}
            getOptionLabel={(option) => option.name}
            getOptionKey={(option) => option.id}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => <TextField {...params} label="Role" />}
          />
          <Autocomplete
            options={groups}
            value={group}
            onChange={(_, value) => setGroup(value)}
            getOptionLabel={(option) => option.name}
            getOptionKey={(option) => option.id}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            noOptionsText="No groups found. Only groups you lead are listed."
            renderInput={(params) => (
              <TextField {...params} label="Location or group" />
            )}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        <Button
          variant="contained"
          onClick={handleAssign}
          disabled={saving || !role || !group}
        >
          Give access
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default LocationAccessDialog;
