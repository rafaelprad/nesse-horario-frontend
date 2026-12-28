import React from 'react';
import { Navigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { AutenticacaoService } from '../services/AutenticacaoService';
import { useAssinatura } from '../hooks/useAssinatura';

interface ProtectedRouteProps {
  children: React.ReactElement;
  rolesPermitidas?: string[];
  exigirAssinatura?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  rolesPermitidas,
  exigirAssinatura = false
}) => {
  const autenticado = AutenticacaoService.isAutenticado();
  const usuario = AutenticacaoService.getUsuario();
  const { status, carregando } = useAssinatura();

  if (!autenticado || !usuario) {
    return <Navigate to="/entrar" replace />;
  }

  if (rolesPermitidas && !rolesPermitidas.includes(String(usuario.perfil).toLowerCase())) {
    return <Navigate to={usuario.perfil === 'administrador' ? '/admin' : '/painel'} replace />;
  }

  if (exigirAssinatura) {
    if (carregando) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
          <CircularProgress />
        </Box>
      );
    }
    if (!status?.ativo) {
      return <Navigate to="/assinatura?bloqueado=true" replace />;
    }
  }

  return children;
};
