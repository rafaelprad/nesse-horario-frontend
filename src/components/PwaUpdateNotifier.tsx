import React, { useEffect, useState } from 'react';
import { Snackbar, Alert, Button } from '@mui/material';

export const PwaUpdateNotifier: React.FC = () => {
  const [novaVersaoDisponivel, setNovaVersaoDisponivel] = useState(false);

  useEffect(() => {
    let buildAtual: number | null = null;

    const checarVersao = async () => {
      if (!navigator.onLine) return;
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { buildTime?: number };
        if (!data.buildTime) return;

        if (buildAtual === null) {
          buildAtual = data.buildTime;
        } else if (data.buildTime !== buildAtual) {
          setNovaVersaoDisponivel(true);
        }
      } catch {
        // silencioso offline
      }
    };

    checarVersao();
    const timer = window.setInterval(checarVersao, 120000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <Snackbar
      open={novaVersaoDisponivel}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert
        severity="info"
        variant="filled"
        action={
          <Button color="inherit" size="small" onClick={() => window.location.reload()}>
            Atualizar
          </Button>
        }
      >
        Nova versão do Nesse Horário disponível!
      </Alert>
    </Snackbar>
  );
};
