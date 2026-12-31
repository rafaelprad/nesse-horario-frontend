import React, { useState } from 'react';
import { Paper, Stack, Typography, Button, Link as MuiLink } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import {
  definirPreferenciaConsentimentoLgpd,
  obterPreferenciaConsentimentoLgpd
} from '../services/analyticsService';

export const LgpdConsentBanner: React.FC = () => {
  const [visivel, setVisivel] = useState<boolean>(() => obterPreferenciaConsentimentoLgpd() === null);

  if (!visivel) return null;

  const escolher = (opcao: 'all' | 'essential') => {
    definirPreferenciaConsentimentoLgpd(opcao);
    setVisivel(false);
  };

  return (
    <Paper
      elevation={8}
      role="region"
      aria-label="Aviso de Privacidade e LGPD"
      sx={{
        position: 'fixed',
        bottom: { xs: 12, sm: 20 },
        left: { xs: 12, sm: 20 },
        right: { xs: 12, sm: 20 },
        maxWidth: 920,
        mx: 'auto',
        p: { xs: 2, sm: 2.5 },
        borderRadius: 3,
        border: '1px solid #CBD5E1',
        bgcolor: '#FFFFFF',
        zIndex: 1300
      }}
    >
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        alignItems={{ xs: 'stretch', md: 'center' }}
        justifyContent="space-between"
      >
        <Typography variant="body2" color="text.secondary">
          🔒 <strong>Sua privacidade (LGPD):</strong> usamos armazenamento local essencial (autenticação e modo offline
          PWA) e medição anônima sem cookies de anúncios para melhorar o Nesse Horário. Consulte nossa{' '}
          <MuiLink component={RouterLink} to="/privacidade" underline="hover" fontWeight={600}>
            Política de Privacidade
          </MuiLink>{' '}
          e os{' '}
          <MuiLink component={RouterLink} to="/termos" underline="hover" fontWeight={600}>
            Termos de Uso
          </MuiLink>
          .
        </Typography>
        <Stack direction="row" spacing={1} flexShrink={0} justifyContent="flex-end">
          <Button size="small" variant="outlined" onClick={() => escolher('essential')}>
            Apenas Essenciais
          </Button>
          <Button size="small" variant="contained" onClick={() => escolher('all')}>
            Aceitar
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
};
