import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Chip,
  Stack,
  Alert,
  Box,
  TextField,
  Button,
  ToggleButton,
  ToggleButtonGroup,
  Divider,
  LinearProgress,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  FormControlLabel,
  Switch
} from '@mui/material';
import { apiFetch, PUBLIC_DOMAIN } from '../../config/apiConfig';
import {
  definirNavegadorIgnoradoAuditoria,
  isNavegadorIgnoradoAuditoria,
  obterVisitanteIdAtual
} from '../../services/analyticsService';

interface AdminMetricas {
  metricas: {
    totalUsuarios: number;
    proprietariosPF: number;
    proprietariosPJ: number;
    totalProprietarios: number;
    assinaturasAtivas: number;
    mrrEstimadoBrl: number;
    totalAgendamentos: number;
  };
  saudeServicos: {
    database: string;
    stripeConfigurado: boolean;
    stripeWebhookConfigurado?: boolean;
    turnstileConfigurado: boolean;
    emailConfigurado: boolean;
    emailProvider?: string;
    whatsappOficialConfigurado?: boolean;
    adminSenhaPadraoEmRisco?: boolean;
  };
  proprietariosRecentes: Array<{
    id: string;
    nomeNegocio: string;
    tipoPessoa: 'PF' | 'PJ';
    slugPublico: string;
    categoria: string | null;
    createdAt: string;
  }>;
}

interface AuditoriaAcessos {
  periodoDias: number;
  kpis: {
    acessosHoje: number;
    visitantesUnicosHoje: number;
    acessosPeriodo: number;
    visitantesUnicosPeriodo: number;
    sessoesPeriodo: number;
    acessosLandingPeriodo: number;
    visitantesUnicosLandingPeriodo: number;
    acessosAgendasPublicasPeriodo: number;
    novosCadastrosPeriodo: number;
    taxaConversaoCadastroPct: number;
    botsFiltradosPeriodo: number;
    internosFiltradosPeriodo?: number;
  };
  porDia: Array<{ data: string; acessos: number; visitantesUnicos: number }>;
  porCanal: Array<{ canal: string; acessos: number; visitantesUnicos: number }>;
  porCampanha: Array<{
    utmSource: string;
    utmMedium: string;
    utmCampaign: string;
    acessos: number;
    visitantesUnicos: number;
  }>;
  porPagina: Array<{ rota: string; acessos: number; visitantesUnicos: number }>;
  porDispositivo: Array<{ dispositivo: string; acessos: number; visitantesUnicos: number }>;
  acessosRecentes: Array<{
    id: string;
    createdAt: string;
    rota: string;
    origemCanal: string;
    utmCampaign: string | null;
    referrerHost: string | null;
    dispositivo: string;
    navegador: string | null;
    pais: string | null;
    cidade: string | null;
  }>;
}

interface ExclusoesIpState {
  ipAtualMascarado: string | null;
  ipAtualJaExcluido: boolean;
  exclusoes: Array<{
    id: string;
    ipMascarado: string;
    rotulo: string;
    createdAt: string;
  }>;
}

interface ChamadoDpoItem {
  id: string;
  protocolo: string;
  nomeSolicitante: string;
  contatoRetorno: string;
  tipoSolicitacao: string;
  mensagem: string;
  status: 'aberto' | 'em_analise' | 'atendido';
  respostaAdmin: string | null;
  atendidoEm: string | null;
  createdAt: string;
}

const LABELS_CANAL: Record<string, string> = {
  instagram: 'Instagram',
  whatsapp: 'WhatsApp',
  google: 'Google',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  email: 'E-mail',
  referencia: 'Outro Site',
  direto: 'Acesso Direto'
};

function formatarDiaCurto(isoDia: string): string {
  const partes = isoDia.split('-');
  if (partes.length === 3) return `${partes[2]}/${partes[1]}`;
  return isoDia;
}

function formatarDataHoraBr(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return iso;
  }
}

export const DashboardAdminPage: React.FC = () => {
  const [dados, setDados] = useState<AdminMetricas | null>(null);
  const [auditoria, setAuditoria] = useState<AuditoriaAcessos | null>(null);
  const [exclusoesIp, setExclusoesIp] = useState<ExclusoesIpState | null>(null);
  const [chamadosDpo, setChamadosDpo] = useState<ChamadoDpoItem[]>([]);
  const [rotuloIp, setRotuloIp] = useState('Minha estrutura / casa');
  const [ipManual, setIpManual] = useState('');
  const [salvandoExclusaoIp, setSalvandoExclusaoIp] = useState(false);
  const [navegadorIgnorado, setNavegadorIgnorado] = useState<boolean>(() => isNavegadorIgnoradoAuditoria());
  const [periodoDias, setPeriodoDias] = useState<number>(30);
  const [carregandoAuditoria, setCarregandoAuditoria] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState<{ tipo: 'success' | 'error'; texto: string } | null>(null);

  const [emailTeste, setEmailTeste] = useState('');
  const [testandoEmail, setTestandoEmail] = useState(false);

  const [novaSenhaAdmin, setNovaSenhaAdmin] = useState('');
  const [alterandoSenha, setAlterandoSenha] = useState(false);

  // Gerador rápido de link rastreável UTM para campanhas de divulgação
  const [utmOrigem, setUtmOrigem] = useState('instagram');
  const [utmMeio, setUtmMeio] = useState('dm');
  const [utmCampanha, setUtmCampanha] = useState('atibaia_psi');

  const linkRastreavel = useMemo(() => {
    const base = `https://${PUBLIC_DOMAIN}/`;
    const params = new URLSearchParams();
    if (utmOrigem.trim()) params.set('utm_source', utmOrigem.trim().toLowerCase());
    if (utmMeio.trim()) params.set('utm_medium', utmMeio.trim().toLowerCase());
    if (utmCampanha.trim()) {
      params.set(
        'utm_campaign',
        utmCampanha
          .trim()
          .toLowerCase()
          .replace(/\s+/g, '_')
      );
    }
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  }, [utmOrigem, utmMeio, utmCampanha]);

  const carregar = useCallback(() => {
    apiFetch<AdminMetricas>('/api/admin/metricas')
      .then((res) => setDados(res))
      .catch((err: any) => setErro(err?.message || 'Erro ao carregar governança SaaS.'));
  }, []);

  const carregarAuditoria = useCallback((dias: number) => {
    setCarregandoAuditoria(true);
    apiFetch<{ sucesso: boolean; auditoria: AuditoriaAcessos }>(`/api/admin/auditoria-acessos?dias=${dias}`)
      .then((res) => setAuditoria(res.auditoria))
      .catch((err: any) => {
        setAviso({ tipo: 'error', texto: err?.message || 'Erro ao carregar auditoria de acessos.' });
      })
      .finally(() => setCarregandoAuditoria(false));
  }, []);

  const carregarExclusoesIp = useCallback(() => {
    apiFetch<{
      sucesso: boolean;
      ipAtualMascarado: string | null;
      ipAtualJaExcluido: boolean;
      exclusoes: ExclusoesIpState['exclusoes'];
    }>('/api/admin/auditoria-exclusoes')
      .then((res) =>
        setExclusoesIp({
          ipAtualMascarado: res.ipAtualMascarado,
          ipAtualJaExcluido: res.ipAtualJaExcluido,
          exclusoes: res.exclusoes || []
        })
      )
      .catch(() => undefined);
  }, []);

  const carregarChamadosDpo = useCallback(() => {
    apiFetch<{ sucesso: boolean; chamados: ChamadoDpoItem[] }>('/api/admin/lgpd-chamados')
      .then((res) => setChamadosDpo(res.chamados || []))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    carregar();
    carregarExclusoesIp();
    carregarChamadosDpo();
  }, [carregar, carregarExclusoesIp, carregarChamadosDpo]);

  const handleAtualizarChamadoDpo = async (id: string, status: 'em_analise' | 'atendido') => {
    setAviso(null);
    try {
      await apiFetch(`/api/admin/lgpd-chamados/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setAviso({ tipo: 'success', texto: `Solicitação LGPD marcada como "${status}".` });
      carregarChamadosDpo();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao atualizar solicitação LGPD.' });
    }
  };

  useEffect(() => {
    carregarAuditoria(periodoDias);
  }, [carregarAuditoria, periodoDias]);

  const handleIgnorarMeuIp = async (usarIpManual = false) => {
    setAviso(null);
    setSalvandoExclusaoIp(true);
    try {
      const payload: Record<string, any> = {
        rotulo: rotuloIp.trim() || 'Minha estrutura / escritório'
      };
      if (usarIpManual && ipManual.trim()) {
        payload.ip = ipManual.trim();
      } else {
        const vid = obterVisitanteIdAtual();
        if (vid) payload.visitanteId = vid;
      }

      const res = await apiFetch<{ sucesso: boolean; mensagem: string }>('/api/admin/auditoria-exclusoes/ip', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (!usarIpManual) {
        definirNavegadorIgnoradoAuditoria(true);
        setNavegadorIgnorado(true);
      } else {
        setIpManual('');
      }
      setAviso({ tipo: 'success', texto: res.mensagem });
      carregarExclusoesIp();
      carregarAuditoria(periodoDias);
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao adicionar exclusão de IP.' });
    } finally {
      setSalvandoExclusaoIp(false);
    }
  };

  const handleRemoverExclusaoIp = async (id: string) => {
    setAviso(null);
    try {
      await apiFetch(`/api/admin/auditoria-exclusoes/${id}`, { method: 'DELETE' });
      setAviso({ tipo: 'success', texto: 'Regra de exclusão de IP removida.' });
      carregarExclusoesIp();
      carregarAuditoria(periodoDias);
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao remover exclusão de IP.' });
    }
  };

  const handleAlternarNavegadorIgnorado = (checked: boolean) => {
    definirNavegadorIgnoradoAuditoria(checked);
    setNavegadorIgnorado(checked);
    setAviso({
      tipo: 'success',
      texto: checked
        ? 'Este navegador agora está marcado como interno e não será contabilizado mesmo se o IP mudar.'
        : 'Este navegador voltou a enviar eventos normais de acesso (se o IP não estiver na lista de exclusão).'
    });
  };

  const handleCopiarLinkUtm = async () => {
    try {
      await navigator.clipboard.writeText(linkRastreavel);
      setAviso({ tipo: 'success', texto: `Link de divulgação copiado: ${linkRastreavel}` });
    } catch {
      setAviso({ tipo: 'error', texto: 'Não foi possível copiar automaticamente. Copie o link exibido no campo.' });
    }
  };

  const handleTestarEmail = async () => {
    setAviso(null);
    setTestandoEmail(true);
    try {
      const res = await apiFetch<{ sucesso: boolean; mensagem: string }>('/api/admin/testar-email', {
        method: 'POST',
        body: JSON.stringify({ email: emailTeste || undefined })
      });
      setAviso({ tipo: 'success', texto: res.mensagem });
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao testar envio de e-mail.' });
    } finally {
      setTestandoEmail(false);
    }
  };

  const handleAlterarSenhaAdmin = async () => {
    if (novaSenhaAdmin.length < 8) {
      setAviso({ tipo: 'error', texto: 'Informe uma nova senha forte com pelo menos 8 caracteres.' });
      return;
    }
    setAviso(null);
    setAlterandoSenha(true);
    try {
      const res = await apiFetch<{ sucesso: boolean; mensagem: string }>('/api/admin/alterar-senha', {
        method: 'POST',
        body: JSON.stringify({ novaSenha: novaSenhaAdmin })
      });
      setNovaSenhaAdmin('');
      setAviso({ tipo: 'success', texto: res.mensagem });
      carregar();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao alterar senha do administrador.' });
    } finally {
      setAlterandoSenha(false);
    }
  };

  const maxAcessosDia = useMemo(() => {
    if (!auditoria?.porDia?.length) return 1;
    return Math.max(1, ...auditoria.porDia.map((d) => d.acessos));
  }, [auditoria]);

  const serieExibida = useMemo(() => {
    if (!auditoria?.porDia?.length) return [];
    // Mantém gráfico legível no mobile exibindo até os últimos 30 dias em barras
    return auditoria.porDia.slice(-30);
  }, [auditoria]);

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>
        Governança SaaS — Nesse Horário
      </Typography>

      {erro && <Alert severity="error" sx={{ mb: 3 }}>{erro}</Alert>}
      {aviso && (
        <Alert severity={aviso.tipo} sx={{ mb: 3 }} onClose={() => setAviso(null)}>
          {aviso.texto}
        </Alert>
      )}

      {dados && (
        <>
          {dados.saudeServicos.adminSenhaPadraoEmRisco && (
            <Alert severity="error" sx={{ mb: 3 }}>
              <strong>Atenção de Segurança (Produção):</strong> a conta padrão{' '}
              <code>admin@nessehorario.com.br</code> ainda está usando a senha inicial da seed. Altere abaixo agora mesmo.
            </Alert>
          )}

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">MRR Estimado (BRL)</Typography>
                  <Typography variant="h4" color="success.main">
                    R$ {dados.metricas.mrrEstimadoBrl.toFixed(2).replace('.', ',')}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">Assinaturas Ativas</Typography>
                  <Typography variant="h4" color="primary">{dados.metricas.assinaturasAtivas}</Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">Proprietários PF / PJ</Typography>
                  <Typography variant="h5" fontWeight={800}>
                    {dados.metricas.proprietariosPF} PF · {dados.metricas.proprietariosPJ} PJ
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={6} md={3}>
              <Card>
                <CardContent>
                  <Typography variant="caption" color="text.secondary">Total Agendamentos</Typography>
                  <Typography variant="h4">{dados.metricas.totalAgendamentos}</Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* AUDITORIA DE ACESSOS E EFICÁCIA DA DIVULGAÇÃO */}
          <Card sx={{ mb: 3, border: '1px solid #CCFBF1' }}>
            <CardContent>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'flex-start', sm: 'center' }}
                spacing={1.5}
                sx={{ mb: 2 }}
              >
                <Box>
                  <Typography variant="h6" fontWeight={800}>
                    📊 Auditoria de Acessos & Divulgação
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Acompanhe quantas pessoas reais acessam a plataforma, de onde vêm (Instagram, WhatsApp, Google, UTMs) e a conversão em cadastros.
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <ToggleButtonGroup
                    size="small"
                    exclusive
                    value={periodoDias}
                    onChange={(_e, val) => {
                      if (val) setPeriodoDias(val);
                    }}
                  >
                    <ToggleButton value={1}>Hoje</ToggleButton>
                    <ToggleButton value={7}>7d</ToggleButton>
                    <ToggleButton value={30}>30d</ToggleButton>
                    <ToggleButton value={90}>90d</ToggleButton>
                  </ToggleButtonGroup>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={carregandoAuditoria}
                    onClick={() => carregarAuditoria(periodoDias)}
                  >
                    {carregandoAuditoria ? 'Atualizando...' : 'Atualizar'}
                  </Button>
                </Stack>
              </Stack>

              {carregandoAuditoria && <LinearProgress sx={{ mb: 2 }} />}

              {auditoria && (
                <>
                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={6} md={3}>
                      <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#F0FDFA', border: '1px solid #99F6E4' }}>
                        <Typography variant="caption" color="text.secondary">
                          Pessoas Únicas ({periodoDias === 1 ? 'Hoje' : `${periodoDias}d`})
                        </Typography>
                        <Typography variant="h4" fontWeight={800} color="primary.main">
                          {auditoria.kpis.visitantesUnicosPeriodo}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Hoje: <strong>{auditoria.kpis.visitantesUnicosHoje}</strong> únicos
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6} md={3}>
                      <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                        <Typography variant="caption" color="text.secondary">
                          Acessos / Pageviews ({periodoDias === 1 ? 'Hoje' : `${periodoDias}d`})
                        </Typography>
                        <Typography variant="h4" fontWeight={800}>
                          {auditoria.kpis.acessosPeriodo}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Hoje: <strong>{auditoria.kpis.acessosHoje}</strong> · Sessões: {auditoria.kpis.sessoesPeriodo}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6} md={3}>
                      <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                        <Typography variant="caption" color="text.secondary">
                          Landing vs Agendas Públicas
                        </Typography>
                        <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5 }}>
                          {auditoria.kpis.acessosLandingPeriodo} / {auditoria.kpis.acessosAgendasPublicasPeriodo}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Landing únicos: <strong>{auditoria.kpis.visitantesUnicosLandingPeriodo}</strong>
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6} md={3}>
                      <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#ECFDF5', border: '1px solid #A7F3D0' }}>
                        <Typography variant="caption" color="text.secondary">
                          Cadastros no Período
                        </Typography>
                        <Typography variant="h4" fontWeight={800} color="success.main">
                          {auditoria.kpis.novosCadastrosPeriodo}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Conversão: <strong>{auditoria.kpis.taxaConversaoCadastroPct}%</strong> · Bots:{' '}
                          {auditoria.kpis.botsFiltradosPeriodo} · Internos: {auditoria.kpis.internosFiltradosPeriodo || 0}
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  {/* Gráfico Diário de Acessos */}
                  <Box sx={{ mb: 3 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                      <Typography variant="subtitle2" fontWeight={700}>
                        Evolução Diária de Acessos Humanos (últimos {serieExibida.length} dias)
                      </Typography>
                      <Stack direction="row" spacing={1.5}>
                        <Typography variant="caption" color="primary.main">■ Visitantes Únicos</Typography>
                        <Typography variant="caption" color="text.secondary">■ Total Acessos</Typography>
                      </Stack>
                    </Stack>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'flex-end',
                        gap: 0.6,
                        height: 120,
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        overflowX: 'auto'
                      }}
                    >
                      {serieExibida.map((dia) => {
                        const alturaTotal = Math.max(4, Math.round((dia.acessos / maxAcessosDia) * 86));
                        const alturaUnicos = Math.max(
                          dia.visitantesUnicos > 0 ? 4 : 0,
                          Math.round((dia.visitantesUnicos / maxAcessosDia) * 86)
                        );
                        return (
                          <Box
                            key={dia.data}
                            title={`${formatarDiaCurto(dia.data)}: ${dia.visitantesUnicos} visitantes únicos · ${dia.acessos} acessos`}
                            sx={{
                              flex: '1 0 18px',
                              minWidth: 16,
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'flex-end',
                              height: '100%'
                            }}
                          >
                            <Box
                              sx={{
                                width: '100%',
                                maxWidth: 26,
                                height: `${alturaTotal}px`,
                                bgcolor: '#CBD5E1',
                                borderRadius: '4px 4px 0 0',
                                position: 'relative',
                                display: 'flex',
                                alignItems: 'flex-end'
                              }}
                            >
                              <Box
                                sx={{
                                  width: '100%',
                                  height: `${alturaUnicos}px`,
                                  bgcolor: '#0F766E',
                                  borderRadius: '4px 4px 0 0'
                                }}
                              />
                            </Box>
                            <Typography
                              variant="caption"
                              sx={{ fontSize: '0.62rem', color: 'text.secondary', mt: 0.5, whiteSpace: 'nowrap' }}
                            >
                              {formatarDiaCurto(dia.data)}
                            </Typography>
                          </Box>
                        );
                      })}
                    </Box>
                  </Box>

                  {/* Canais de Origem + Dispositivos + Páginas Mais Acessadas */}
                  <Grid container spacing={2} sx={{ mb: 3 }}>
                    <Grid item xs={12} md={4}>
                      <Box sx={{ p: 2, borderRadius: 2, border: '1px solid #E2E8F0', height: '100%' }}>
                        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                          Canais de Origem
                        </Typography>
                        {auditoria.porCanal.length === 0 ? (
                          <Typography variant="body2" color="text.secondary">
                            Nenhum acesso registrado neste período.
                          </Typography>
                        ) : (
                          <Stack spacing={1}>
                            {auditoria.porCanal.map((c) => {
                              const pct =
                                auditoria.kpis.visitantesUnicosPeriodo > 0
                                  ? Math.min(100, Math.round((c.visitantesUnicos / auditoria.kpis.visitantesUnicosPeriodo) * 100))
                                  : 0;
                              return (
                                <Box key={c.canal}>
                                  <Stack direction="row" justifyContent="space-between">
                                    <Typography variant="body2" fontWeight={600}>
                                      {LABELS_CANAL[c.canal] || c.canal}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      <strong>{c.visitantesUnicos}</strong> únicos ({c.acessos} acessos)
                                    </Typography>
                                  </Stack>
                                  <LinearProgress variant="determinate" value={pct} sx={{ height: 6, borderRadius: 3, mt: 0.4 }} />
                                </Box>
                              );
                            })}
                          </Stack>
                        )}
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Box sx={{ p: 2, borderRadius: 2, border: '1px solid #E2E8F0', height: '100%' }}>
                        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                          Páginas Mais Acessadas
                        </Typography>
                        {auditoria.porPagina.length === 0 ? (
                          <Typography variant="body2" color="text.secondary">
                            Sem acessos no período.
                          </Typography>
                        ) : (
                          <Stack spacing={0.8}>
                            {auditoria.porPagina.slice(0, 8).map((p) => (
                              <Stack key={p.rota} direction="row" justifyContent="space-between" alignItems="center">
                                <Typography
                                  variant="body2"
                                  sx={{ fontFamily: 'monospace', fontSize: '0.8rem', overflow: 'hidden', textOverflow: 'ellipsis' }}
                                >
                                  {p.rota}
                                </Typography>
                                <Chip size="small" label={`${p.visitantesUnicos} u · ${p.acessos} v`} />
                              </Stack>
                            ))}
                          </Stack>
                        )}
                      </Box>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <Box sx={{ p: 2, borderRadius: 2, border: '1px solid #E2E8F0', height: '100%' }}>
                        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                          Dispositivos
                        </Typography>
                        {auditoria.porDispositivo.length === 0 ? (
                          <Typography variant="body2" color="text.secondary">
                            Sem dados no período.
                          </Typography>
                        ) : (
                          <Stack spacing={1}>
                            {auditoria.porDispositivo.map((d) => (
                              <Stack key={d.dispositivo} direction="row" justifyContent="space-between" alignItems="center">
                                <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>
                                  {d.dispositivo === 'mobile' ? '📱 Mobile' : d.dispositivo === 'tablet' ? '📲 Tablet' : '💻 Desktop'}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  <strong>{d.visitantesUnicos}</strong> únicos ({d.acessos} acessos)
                                </Typography>
                              </Stack>
                            ))}
                          </Stack>
                        )}
                      </Box>
                    </Grid>
                  </Grid>

                  {/* Campanhas UTM */}
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                      🎯 Desempenho por Campanha de Divulgação (UTM)
                    </Typography>
                    {auditoria.porCampanha.length === 0 ? (
                      <Alert severity="info">
                        Nenhuma visita com parâmetros UTM neste período ainda. Use o gerador abaixo para criar links rastreáveis para Instagram DM, WhatsApp ou anúncios!
                      </Alert>
                    ) : (
                      <TableContainer sx={{ border: '1px solid #E2E8F0', borderRadius: 2 }}>
                        <Table size="small">
                          <TableHead>
                            <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                              <TableCell>Origem (`utm_source`)</TableCell>
                              <TableCell>Meio (`utm_medium`)</TableCell>
                              <TableCell>Campanha (`utm_campaign`)</TableCell>
                              <TableCell align="right">Únicos</TableCell>
                              <TableCell align="right">Acessos</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {auditoria.porCampanha.map((camp, idx) => (
                              <TableRow key={`${camp.utmSource}-${camp.utmMedium}-${camp.utmCampaign}-${idx}`}>
                                <TableCell>{camp.utmSource}</TableCell>
                                <TableCell>{camp.utmMedium}</TableCell>
                                <TableCell><strong>{camp.utmCampaign}</strong></TableCell>
                                <TableCell align="right">{camp.visitantesUnicos}</TableCell>
                                <TableCell align="right">{camp.acessos}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Box>

                  {/* Filtro de Tráfego Interno (Excluir Meu IP / Estrutura) */}
                  <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#FFFBEB', border: '1px solid #FDE68A', mb: 3 }}>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      spacing={1}
                      sx={{ mb: 1.5 }}
                    >
                      <Box>
                        <Typography variant="subtitle2" fontWeight={700}>
                          🛡️ Excluir Acessos da Minha Estrutura (IP + Navegador)
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Impede que seus próprios testes ou acessos da sua rede/Wi-Fi inflam os números de divulgação.
                        </Typography>
                      </Box>
                      {exclusoesIp?.ipAtualMascarado && (
                        <Chip
                          size="small"
                          color={exclusoesIp.ipAtualJaExcluido ? 'success' : 'warning'}
                          label={
                            exclusoesIp.ipAtualJaExcluido
                              ? `IP atual (${exclusoesIp.ipAtualMascarado}) já excluído`
                              : `IP atual: ${exclusoesIp.ipAtualMascarado} (contabilizado)`
                          }
                        />
                      )}
                    </Stack>

                    <Grid container spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
                      <Grid item xs={12} sm={4}>
                        <TextField
                          size="small"
                          label="Identificação (ex: Casa Wi-Fi, Escritório)"
                          fullWidth
                          value={rotuloIp}
                          onChange={(e) => setRotuloIp(e.target.value)}
                        />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <Button
                          variant="contained"
                          color="warning"
                          fullWidth
                          disabled={salvandoExclusaoIp}
                          onClick={() => handleIgnorarMeuIp(false)}
                        >
                          {salvandoExclusaoIp ? 'Salvando...' : '🚫 Ignorar meu IP atual + este navegador'}
                        </Button>
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <FormControlLabel
                          control={
                            <Switch
                              size="small"
                              checked={navegadorIgnorado}
                              onChange={(e) => handleAlternarNavegadorIgnorado(e.target.checked)}
                            />
                          }
                          label={<Typography variant="caption">Ignorar este navegador (mesmo se IP mudar)</Typography>}
                        />
                      </Grid>
                    </Grid>

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                      <TextField
                        size="small"
                        label="Ou informar outro IP manualmente (ex: 189.45.10.22)"
                        fullWidth
                        value={ipManual}
                        onChange={(e) => setIpManual(e.target.value)}
                      />
                      <Button
                        size="small"
                        variant="outlined"
                        disabled={salvandoExclusaoIp || !ipManual.trim()}
                        onClick={() => handleIgnorarMeuIp(true)}
                        sx={{ flexShrink: 0 }}
                      >
                        Adicionar IP Manual
                      </Button>
                    </Stack>

                    {exclusoesIp && exclusoesIp.exclusoes.length > 0 && (
                      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                        {exclusoesIp.exclusoes.map((ex) => (
                          <Chip
                            key={ex.id}
                            size="small"
                            variant="outlined"
                            label={`${ex.rotulo}: ${ex.ipMascarado}`}
                            onDelete={() => handleRemoverExclusaoIp(ex.id)}
                          />
                        ))}
                      </Stack>
                    )}
                  </Box>

                  {/* Gerador de Links Rastreáveis */}
                  <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#F8FAFC', border: '1px solid #E2E8F0', mb: 3 }}>
                    <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                      🔗 Gerador Rápido de Link Rastreável para Divulgação
                    </Typography>
                    <Grid container spacing={1.5} alignItems="center">
                      <Grid item xs={12} sm={3}>
                        <TextField
                          select
                          size="small"
                          label="Canal (utm_source)"
                          fullWidth
                          value={utmOrigem}
                          onChange={(e) => setUtmOrigem(e.target.value)}
                        >
                          <MenuItem value="instagram">Instagram</MenuItem>
                          <MenuItem value="whatsapp">WhatsApp</MenuItem>
                          <MenuItem value="facebook">Facebook</MenuItem>
                          <MenuItem value="google">Google</MenuItem>
                          <MenuItem value="linkedin">LinkedIn</MenuItem>
                          <MenuItem value="indicacao">Indicação</MenuItem>
                        </TextField>
                      </Grid>
                      <Grid item xs={12} sm={3}>
                        <TextField
                          size="small"
                          label="Meio (utm_medium)"
                          placeholder="dm, bio, status, grupo"
                          fullWidth
                          value={utmMeio}
                          onChange={(e) => setUtmMeio(e.target.value)}
                        />
                      </Grid>
                      <Grid item xs={12} sm={4}>
                        <TextField
                          size="small"
                          label="Campanha / Cidade+Nicho"
                          placeholder="atibaia_psi, campinas_nutri"
                          fullWidth
                          value={utmCampanha}
                          onChange={(e) => setUtmCampanha(e.target.value)}
                        />
                      </Grid>
                      <Grid item xs={12} sm={2}>
                        <Button variant="contained" fullWidth onClick={handleCopiarLinkUtm}>
                          Copiar Link
                        </Button>
                      </Grid>
                      <Grid item xs={12}>
                        <Typography
                          variant="caption"
                          sx={{
                            display: 'block',
                            p: 1,
                            borderRadius: 1,
                            bgcolor: '#FFFFFF',
                            border: '1px dashed #94A3B8',
                            fontFamily: 'monospace',
                            wordBreak: 'break-all'
                          }}
                        >
                          {linkRastreavel}
                        </Typography>
                      </Grid>
                    </Grid>
                  </Box>

                  <Divider sx={{ mb: 2 }} />

                  {/* Últimos Acessos Reais */}
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                    🕒 Últimos 20 Acessos Reais (Bots Excluídos)
                  </Typography>
                  {auditoria.acessosRecentes.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      Aguardando primeiros acessos após a publicação da auditoria.
                    </Typography>
                  ) : (
                    <TableContainer sx={{ border: '1px solid #E2E8F0', borderRadius: 2 }}>
                      <Table size="small">
                        <TableHead>
                          <TableRow sx={{ bgcolor: '#F8FAFC' }}>
                            <TableCell>Data/Hora (BR)</TableCell>
                            <TableCell>Página</TableCell>
                            <TableCell>Canal</TableCell>
                            <TableCell>Campanha / Origem</TableCell>
                            <TableCell>Dispositivo</TableCell>
                            <TableCell>Local</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {auditoria.acessosRecentes.map((item) => (
                            <TableRow key={item.id}>
                              <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatarDataHoraBr(item.createdAt)}</TableCell>
                              <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>{item.rota}</TableCell>
                              <TableCell>
                                <Chip
                                  size="small"
                                  color={item.origemCanal === 'instagram' || item.origemCanal === 'whatsapp' ? 'primary' : 'default'}
                                  label={LABELS_CANAL[item.origemCanal] || item.origemCanal}
                                />
                              </TableCell>
                              <TableCell>{item.utmCampaign || item.referrerHost || '-'}</TableCell>
                              <TableCell>
                                {item.dispositivo}
                                {item.navegador ? ` · ${item.navegador}` : ''}
                              </TableCell>
                              <TableCell>
                                {[item.cidade, item.pais].filter(Boolean).join(', ') || '-'}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>Saúde dos Serviços em Produção</Typography>
              <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
                <Chip
                  color={dados.saudeServicos.database === 'online' ? 'success' : 'error'}
                  label={`Banco de Dados: ${dados.saudeServicos.database}`}
                />
                <Chip
                  color={dados.saudeServicos.stripeConfigurado ? 'success' : 'warning'}
                  label={dados.saudeServicos.stripeConfigurado ? 'Stripe API: Ativo' : 'Stripe API: Pendente'}
                />
                <Chip
                  color={dados.saudeServicos.stripeWebhookConfigurado ? 'success' : 'warning'}
                  label={
                    dados.saudeServicos.stripeWebhookConfigurado
                      ? 'Stripe Webhook: Ativo'
                      : 'Stripe Webhook: Pendente'
                  }
                />
                <Chip
                  color={dados.saudeServicos.turnstileConfigurado ? 'success' : 'warning'}
                  label={dados.saudeServicos.turnstileConfigurado ? 'Turnstile: Ativo' : 'Turnstile: Local'}
                />
                <Chip
                  color={dados.saudeServicos.emailConfigurado ? 'success' : 'warning'}
                  label={`E-mail: ${dados.saudeServicos.emailProvider || (dados.saudeServicos.emailConfigurado ? 'Ativo' : 'Log Local')}`}
                />
                <Chip
                  color={dados.saudeServicos.whatsappOficialConfigurado ? 'success' : 'default'}
                  label={
                    dados.saudeServicos.whatsappOficialConfigurado
                      ? 'WhatsApp Oficial Meta: Ativo'
                      : 'WhatsApp: Modo Manual (R$ 0)'
                  }
                />
              </Stack>
            </CardContent>
          </Card>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    📧 Teste Rápido de E-mail (SPF/DKIM / Resend / SMTP)
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Dispara 1 e-mail transacional real pelo servidor de produção para validar recuperação de senha.
                  </Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                    <TextField
                      size="small"
                      label="E-mail de destino (ou vazio para o seu)"
                      fullWidth
                      value={emailTeste}
                      onChange={(e) => setEmailTeste(e.target.value)}
                    />
                    <Button
                      variant="contained"
                      disabled={testandoEmail}
                      onClick={handleTestarEmail}
                      sx={{ flexShrink: 0 }}
                    >
                      {testandoEmail ? 'Enviando...' : 'Testar Envio'}
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    🔐 Alterar Senha do Administrador
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Rotacione a senha da sua conta administradora diretamente com hash bcrypt seguro.
                  </Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                    <TextField
                      size="small"
                      type="password"
                      label="Nova senha forte (mín. 8 caracteres)"
                      fullWidth
                      value={novaSenhaAdmin}
                      onChange={(e) => setNovaSenhaAdmin(e.target.value)}
                    />
                    <Button
                      variant="contained"
                      color="warning"
                      disabled={alterandoSenha || novaSenhaAdmin.length < 8}
                      onClick={handleAlterarSenhaAdmin}
                      sx={{ flexShrink: 0 }}
                    >
                      {alterandoSenha ? 'Salvando...' : 'Atualizar Senha'}
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                <Box>
                  <Typography variant="h6">📩 Solicitações LGPD — Canal Oficial DPO</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Pedidos enviados diretamente pelo formulário de /privacidade (sem depender de servidor de e-mail).
                  </Typography>
                </Box>
                <Button size="small" variant="outlined" onClick={carregarChamadosDpo}>
                  Atualizar
                </Button>
              </Stack>
              {chamadosDpo.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  Nenhuma solicitação LGPD registrada até o momento.
                </Typography>
              ) : (
                <Stack spacing={1.5}>
                  {chamadosDpo.map((ch) => (
                    <Box
                      key={ch.id}
                      sx={{ p: 1.5, borderRadius: 2, border: '1px solid #E2E8F0', bgcolor: '#F8FAFC' }}
                    >
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        justifyContent="space-between"
                        alignItems={{ sm: 'center' }}
                        gap={1}
                        mb={0.75}
                      >
                        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                          <Chip size="small" label={ch.protocolo} color="primary" />
                          <Chip
                            size="small"
                            label={ch.status}
                            color={ch.status === 'atendido' ? 'success' : ch.status === 'em_analise' ? 'warning' : 'error'}
                          />
                          <Typography variant="subtitle2" fontWeight={700}>
                            {ch.nomeSolicitante}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            ({ch.contatoRetorno} · {ch.tipoSolicitacao} · {formatarDataHoraBr(ch.createdAt)})
                          </Typography>
                        </Stack>
                        {ch.status !== 'atendido' && (
                          <Stack direction="row" spacing={1}>
                            {ch.status === 'aberto' && (
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => handleAtualizarChamadoDpo(ch.id, 'em_analise')}
                              >
                                Em análise
                              </Button>
                            )}
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              onClick={() => handleAtualizarChamadoDpo(ch.id, 'atendido')}
                            >
                              Marcar Atendido
                            </Button>
                          </Stack>
                        )}
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {ch.mensagem}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Agendas Recentes</Typography>
              <Stack spacing={1}>
                {dados.proprietariosRecentes.map((p) => (
                  <Box
                    key={p.id}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      border: '1px solid #E2E8F0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <Box>
                      <Typography fontWeight={700}>{p.nomeNegocio}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        /agendar/{p.slugPublico} · {p.categoria || 'Geral'}
                      </Typography>
                    </Box>
                    <Chip size="small" label={p.tipoPessoa} color={p.tipoPessoa === 'PJ' ? 'primary' : 'default'} />
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </>
      )}
    </Container>
  );
};
