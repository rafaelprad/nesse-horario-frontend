import { useEffect, useState, useCallback } from 'react';
import { AssinaturaService, StatusAssinatura } from '../services/AssinaturaService';
import { AutenticacaoService } from '../services/AutenticacaoService';

export function useAssinatura() {
  const [status, setStatus] = useState<StatusAssinatura | null>(null);
  const [carregando, setCarregando] = useState<boolean>(true);

  const recarregar = useCallback(async () => {
    if (!AutenticacaoService.isAutenticado()) {
      setStatus(null);
      setCarregando(false);
      return;
    }
    setCarregando(true);
    const res = await AssinaturaService.verificarMinhaAssinatura();
    setStatus(res);
    setCarregando(false);
  }, []);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  return { status, carregando, recarregar };
}
