import React, { useEffect, useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Stack,
  Chip,
  Box,
  IconButton,
  Tooltip
} from '@mui/material';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import CloudDoneIcon from '@mui/icons-material/CloudDone';
import CloudOffIcon from '@mui/icons-material/CloudOff';
import SyncIcon from '@mui/icons-material/Sync';
import LogoutIcon from '@mui/icons-material/Logout';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AutenticacaoService, UsuarioSessao } from '../services/AutenticacaoService';
import { OfflineSyncService } from '../services/offlineSyncService';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [usuario, setUsuario] = useState<UsuarioSessao | null>(AutenticacaoService.getUsuario());
  const [online, setOnline] = useState<boolean>(navigator.onLine);
  const [pendencias, setPendencias] = useState<number>(0);
  const [sincronizando, setSincronizando] = useState<boolean>(false);

  useEffect(() => {
    const atualizarAuth = () => setUsuario(AutenticacaoService.getUsuario());
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);

    window.addEventListener('nh:auth-changed', atualizarAuth);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('nh:auth-changed', atualizarAuth);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!usuario?.id) {
      setPendencias(0);
      return;
    }
    const atualizarContagem = async () => {
      const count = await OfflineSyncService.contarPendencias(usuario.id);
      setPendencias(count);
    };
    atualizarContagem();
    window.addEventListener('nh:outbox-updated', atualizarContagem);
    return () => window.removeEventListener('nh:outbox-updated', atualizarContagem);
  }, [usuario?.id]);

  const handleSyncManual = async () => {
    if (!usuario?.id || !online) return;
    setSincronizando(true);
    try {
      await OfflineSyncService.sincronizarBidirecional(usuario.id);
    } finally {
      setSincronizando(false);
    }
  };

  const handleLogout = async () => {
    await AutenticacaoService.logout();
    navigate('/entrar');
  };

  return (
    <AppBar position="sticky" color="inherit" elevation={1} sx={{ bgcolor: '#FFFFFF' }}>
      <Toolbar sx={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
          sx={{ cursor: 'pointer' }}
          onClick={() => navigate('/')}
        >
          <Box
            sx={{
              bgcolor: 'primary.main',
              color: '#fff',
              p: 0.75,
              borderRadius: 2,
              display: 'flex'
            }}
          >
            <EventAvailableIcon fontSize="small" />
          </Box>
          <Typography variant="h6" color="primary.main" sx={{ fontWeight: 800 }}>
            {t('brand')}
          </Typography>
        </Stack>

        <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
          <Chip
            size="small"
            icon={online ? <CloudDoneIcon /> : <CloudOffIcon />}
            label={
              sincronizando
                ? t('status.sincronizando')
                : online
                ? pendencias > 0
                  ? `${t('status.online')} (${pendencias})`
                  : t('status.online')
                : t('status.offline')
            }
            color={online ? 'success' : 'warning'}
            variant="outlined"
          />

          {usuario && online && (
            <Tooltip title="Sincronizar agenda agora">
              <IconButton size="small" onClick={handleSyncManual} disabled={sincronizando}>
                <SyncIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}

          <Button size="small" onClick={() => i18n.changeLanguage(i18n.language === 'pt' ? 'en' : 'pt')}>
            {i18n.language === 'pt' ? 'PT' : 'EN'}
          </Button>

          {!usuario ? (
            <>
              <Button size="small" onClick={() => navigate('/assinatura')}>
                {t('nav.planos')}
              </Button>
              <Button variant="contained" size="small" onClick={() => navigate('/entrar')}>
                {t('nav.entrar')}
              </Button>
            </>
          ) : (
            <>
              {usuario.perfil === 'administrador' ? (
                <Button size="small" onClick={() => navigate('/admin')}>
                  {t('nav.admin')}
                </Button>
              ) : (
                <>
                  <Button size="small" onClick={() => navigate('/painel')}>
                    {t('nav.painel')}
                  </Button>
                  <Button size="small" onClick={() => navigate('/assinatura')}>
                    {t('nav.planos')}
                  </Button>
                </>
              )}
              <Tooltip title={t('nav.sair')}>
                <IconButton size="small" color="error" onClick={handleLogout}>
                  <LogoutIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </>
          )}
        </Stack>
      </Toolbar>
    </AppBar>
  );
};
