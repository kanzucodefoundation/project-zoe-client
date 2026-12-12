import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Card,
  CardActionArea,
  CardContent,
  CircularProgress,
  Container,
  Stack,
  Typography,
} from '@mui/material';
import { AccountBalanceWallet as OverviewIcon } from '@mui/icons-material';
import { get } from '../../../utils/ajax';
import { remoteRoutes } from '../../../data/constants';

interface LeaderGroup {
  id: number;
  name: string;
}

export default function FinanceOverviewEntry() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<LeaderGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    get(
      `${remoteRoutes.myGroups}?role=Leader`,
      (data: LeaderGroup[]) => {
        if (data.length === 1) {
          // Single group — go straight to its overview
          navigate(`/finance/overview/${data[0].id}`, { replace: true });
        } else {
          setGroups(data);
          setLoading(false);
        }
      },
      (err: any) => {
        setError(err?.message ?? 'Failed to load your groups.');
        setLoading(false);
      },
    );
  }, [navigate]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" pt={10}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Typography variant="h5" fontWeight={600} mb={1}>
        Finance Overview
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {!error && groups.length === 0 && (
        <Alert severity="info">
          You are not currently assigned as a leader of any group. Contact your
          administrator to be assigned.
        </Alert>
      )}

      {groups.length > 1 && (
        <>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Select a group to view its finance overview.
          </Typography>
          <Stack spacing={2}>
            {groups.map((group) => (
              <Card key={group.id} variant="outlined">
                <CardActionArea
                  onClick={() => navigate(`/finance/overview/${group.id}`)}
                  sx={{ px: 2, py: 1.5 }}
                >
                  <CardContent sx={{ p: 0 }}>
                    <Stack direction="row" alignItems="center" spacing={2}>
                      <OverviewIcon color="primary" />
                      <Typography variant="subtitle1" fontWeight={500}>
                        {group.name}
                      </Typography>
                    </Stack>
                  </CardContent>
                </CardActionArea>
              </Card>
            ))}
          </Stack>
        </>
      )}
    </Container>
  );
}
