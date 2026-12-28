import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import { del, get, post, put, serverMessage } from '../../../utils/ajax';
import { remoteRoutes } from '../../../data/constants';
import {
  locationPermissionLabel,
  locationPermissions,
} from '../../../data/locationPermissions';
import type { LocationRole } from './types';

interface RoleForm {
  id?: number;
  name: string;
  description: string;
  permissions: string[];
}

const EMPTY_FORM: RoleForm = { name: '', description: '', permissions: [] };

/**
 * Roles whose permissions apply at the location they are assigned at.
 *
 * Every request passes its own error handler: the shared one signs the user out
 * on a 403, which here only means they may not manage these roles.
 */
const LocationRoles = () => {
  const [roles, setRoles] = useState<LocationRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<RoleForm | null>(null);
  const [toDelete, setToDelete] = useState<LocationRole | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRoles = useCallback(() => {
    get(
      remoteRoutes.locationRoles,
      (data: LocationRole[]) => {
        setRoles(
          [...(data ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
        );
        setLoadError(null);
        setLoading(false);
      },
      (err) => {
        setLoadError(serverMessage(err, 'Could not load location roles'));
        setLoading(false);
      },
    );
  }, []);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  const openForm = (role?: LocationRole) => {
    setError(null);
    setForm(
      role
        ? {
            id: role.id,
            name: role.name,
            description: role.description ?? '',
            permissions: [...role.permissions],
          }
        : EMPTY_FORM,
    );
  };

  const onFailure = (fallback: string) => (err: unknown) => {
    setError(serverMessage(err, fallback));
    setSaving(false);
  };

  const handleSave = () => {
    if (!form) return;
    setSaving(true);
    setError(null);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      permissions: form.permissions,
    };
    const onSuccess = () => {
      toast.success(
        form.id ? 'Location role updated' : 'Location role created',
      );
      setSaving(false);
      setForm(null);
      fetchRoles();
    };
    const onError = onFailure('Could not save the role');

    if (form.id) {
      put(
        `${remoteRoutes.locationRoles}/${form.id}`,
        payload,
        onSuccess,
        onError,
      );
    } else {
      post(remoteRoutes.locationRoles, payload, onSuccess, onError);
    }
  };

  const handleDelete = () => {
    if (!toDelete) return;
    setSaving(true);
    setError(null);
    del(
      `${remoteRoutes.locationRoles}/${toDelete.id}`,
      () => {
        toast.success('Location role deleted');
        setSaving(false);
        setToDelete(null);
        fetchRoles();
      },
      onFailure('Could not delete the role'),
    );
  };

  return (
    <>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        gap={1.5}
        mb={2}
      >
        <Box>
          <Typography variant="h5">Location Roles ({roles.length})</Typography>
          <Typography variant="body2" color="text.secondary">
            What a person can do at a location and everything below it. Assign
            them from the Users tab with the location button.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => openForm()}
          sx={{ flexShrink: 0, alignSelf: { sm: 'flex-start' } }}
        >
          Add Location Role
        </Button>
      </Stack>

      {loading && (
        <Box py={6} textAlign="center">
          <CircularProgress size={28} />
        </Box>
      )}
      {loadError && <Alert severity="error">{loadError}</Alert>}
      {!loading && !loadError && roles.length === 0 && (
        <Typography color="text.secondary" textAlign="center" py={4}>
          No location roles have been created yet.
        </Typography>
      )}

      <Stack spacing={1.5}>
        {roles.map((role) => (
          <Paper key={role.id} variant="outlined" sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" gap={1}>
              <Box minWidth={0}>
                <Typography variant="subtitle1" fontWeight={600}>
                  {role.name}
                </Typography>
                <Typography variant="body2" color="text.secondary" mb={1}>
                  {role.description}
                </Typography>
              </Box>
              <Box flexShrink={0}>
                <IconButton
                  size="small"
                  aria-label={`Edit ${role.name}`}
                  onClick={() => openForm(role)}
                >
                  <EditIcon />
                </IconButton>
                <IconButton
                  size="small"
                  color="error"
                  aria-label={`Delete ${role.name}`}
                  onClick={() => {
                    setError(null);
                    setToDelete(role);
                  }}
                >
                  <DeleteIcon />
                </IconButton>
              </Box>
            </Stack>
            <Box display="flex" gap={0.5} flexWrap="wrap">
              {role.permissions.map((permission) => (
                <Chip
                  key={permission}
                  label={locationPermissionLabel(permission)}
                  size="small"
                  variant="outlined"
                />
              ))}
            </Box>
          </Paper>
        ))}
      </Stack>

      {form && (
        <Dialog open onClose={() => setForm(null)} maxWidth="sm" fullWidth>
          <DialogTitle>
            {form.id ? 'Edit Location Role' : 'Add Location Role'}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2} pt={1}>
              {error && <Alert severity="error">{error}</Alert>}
              <TextField
                label="Name"
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                slotProps={{ htmlInput: { maxLength: 100 } }}
              />
              <TextField
                label="Description"
                multiline
                minRows={2}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                slotProps={{ htmlInput: { maxLength: 500 } }}
              />
              <Autocomplete
                multiple
                disableCloseOnSelect
                filterSelectedOptions
                options={locationPermissions}
                groupBy={(option) => option.group}
                getOptionLabel={(option) => option.label}
                value={locationPermissions.filter((option) =>
                  form.permissions.includes(option.key),
                )}
                onChange={(_, value) =>
                  setForm({
                    ...form,
                    permissions: value.map((option) => option.key),
                  })
                }
                renderOption={({ key, ...props }, option) => (
                  <li key={key} {...props}>
                    <Box>
                      <Typography variant="body2">{option.label}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {option.description}
                      </Typography>
                    </Box>
                  </li>
                )}
                renderInput={(params) => (
                  <TextField {...params} label="Permissions" />
                )}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setForm(null)}>Cancel</Button>
            <Button
              variant="contained"
              onClick={handleSave}
              disabled={
                saving || !form.name.trim() || form.permissions.length === 0
              }
            >
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {toDelete && (
        <Dialog open onClose={() => setToDelete(null)} maxWidth="xs">
          <DialogTitle>Delete Location Role</DialogTitle>
          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            <Typography>
              Delete "{toDelete.name}"? Everyone assigned this role will lose
              the access it gives them, at every location.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setToDelete(null)}>Cancel</Button>
            <Button
              color="error"
              variant="contained"
              onClick={handleDelete}
              disabled={saving}
            >
              {saving ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
};

export default LocationRoles;
