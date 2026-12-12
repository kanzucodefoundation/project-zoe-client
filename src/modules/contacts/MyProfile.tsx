import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import type { RootState } from '../../data/store';
import { localRoutes } from '../../data/constants';

export default function MyProfile() {
  const navigate = useNavigate();
  const { user } = useSelector((state: RootState) => state.core);

  useEffect(() => {
    if (user?.contactId) {
      navigate(
        localRoutes.contactsDetails.replace(':contactId', String(user.contactId)),
        { replace: true },
      );
    } else {
      navigate(localRoutes.contacts, { replace: true });
    }
  }, [navigate, user]);

  return (
    <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" minHeight="40vh" gap={2}>
      <CircularProgress size={32} />
      <Typography variant="body2" color="text.secondary">Loading your profile…</Typography>
    </Box>
  );
}
