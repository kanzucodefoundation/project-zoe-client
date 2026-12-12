import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { get } from '../../utils/ajax';
import { remoteRoutes, localRoutes } from '../../data/constants';

export default function MyProfile() {
  const navigate = useNavigate();

  useEffect(() => {
    get(
      remoteRoutes.profile,
      (contact: { id: number }) => {
        navigate(
          localRoutes.contactsDetails.replace(':contactId', String(contact.id)),
          { replace: true },
        );
      },
      () => {
        navigate(localRoutes.contacts, { replace: true });
      },
    );
  }, [navigate]);

  return (
    <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" minHeight="40vh" gap={2}>
      <CircularProgress size={32} />
      <Typography variant="body2" color="text.secondary">Loading your profile…</Typography>
    </Box>
  );
}
