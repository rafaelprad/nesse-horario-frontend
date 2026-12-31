import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { theme } from './theme/theme';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PwaUpdateNotifier } from './components/PwaUpdateNotifier';
import { LgpdConsentBanner } from './components/LgpdConsentBanner';
import { registrarAcessoPagina } from './services/analyticsService';
import { LandingPage } from './modules/landing/LandingPage';
import { AutenticarPage } from './modules/autenticar/AutenticarPage';
import { RedefinirSenhaPage } from './modules/autenticar/RedefinirSenhaPage';
import { AssinaturaPage } from './modules/assinatura/AssinaturaPage';
import { SucessoPagamentoPage } from './modules/assinatura/SucessoPagamentoPage';
import { DashboardProprietarioPage } from './modules/proprietario/DashboardProprietarioPage';
import { AgendamentoPublicoPage } from './modules/publico/AgendamentoPublicoPage';
import { GerenciarReservaPublicaPage } from './modules/publico/GerenciarReservaPublicaPage';
import { DashboardAdminPage } from './modules/admin/DashboardAdminPage';
import { PoliticaPrivacidadePage } from './modules/legal/PoliticaPrivacidadePage';
import { TermosUsoPage } from './modules/legal/TermosUsoPage';

const GlobalEventListener: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onPaywall = () => navigate('/assinatura?bloqueado=true');
    const onExpired = () => navigate('/entrar');

    window.addEventListener('nh:paywall-blocked', onPaywall);
    window.addEventListener('nh:session-expired', onExpired);
    return () => {
      window.removeEventListener('nh:paywall-blocked', onPaywall);
      window.removeEventListener('nh:session-expired', onExpired);
    };
  }, [navigate]);

  useEffect(() => {
    registrarAcessoPagina(location.pathname, location.search);
  }, [location.pathname, location.search]);

  return null;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <GlobalEventListener />
        <Navbar />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/entrar" element={<AutenticarPage />} />
          <Route path="/redefinir-senha" element={<RedefinirSenhaPage />} />
          <Route path="/assinatura" element={<AssinaturaPage />} />
          <Route path="/privacidade" element={<PoliticaPrivacidadePage />} />
          <Route path="/termos" element={<TermosUsoPage />} />
          <Route
            path="/assinatura/sucesso"
            element={
              <ProtectedRoute>
                <SucessoPagamentoPage />
              </ProtectedRoute>
            }
          />

          {/* Rotas públicas B2B2C (Agendamento, Confirmação e Desmarcação pelo Cliente Final) */}
          <Route path="/agendar/:slug" element={<AgendamentoPublicoPage />} />
          <Route path="/confirmacao/:slug/:token" element={<GerenciarReservaPublicaPage />} />
          <Route path="/r/:token" element={<GerenciarReservaPublicaPage />} />

          {/* Painel do Proprietário (Auth + RBAC + Paywall Rigoroso) */}
          <Route
            path="/painel"
            element={
              <ProtectedRoute rolesPermitidas={['proprietario', 'administrador']} exigirAssinatura>
                <DashboardProprietarioPage />
              </ProtectedRoute>
            }
          />

          {/* Painel Interno de Governança SaaS (Somente Administrador) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute rolesPermitidas={['administrador']}>
                <DashboardAdminPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <PwaUpdateNotifier />
        <LgpdConsentBanner />
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
