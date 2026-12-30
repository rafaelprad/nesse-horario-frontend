import React, { useEffect, useState, useCallback } from 'react';
import {
  Container,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Alert,
  Chip,
  TextField,
  Divider,
  Box,
  CircularProgress,
  Tabs,
  Tab
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { apiFetch, PUBLIC_DOMAIN } from '../../config/apiConfig';
import { SobreProfissionalCard, SobreProfissionalData } from '../../components/SobreProfissionalCard';
import { labelComunicadorOnline } from '../../services/whatsappService';
import {
  baixarArquivoIcsEvento,
  gerarLinkGoogleCalendarEvento,
  gerarLinkOutlookTeamsEvento
} from '../../services/calendarLinks';

interface ReservaDetalhe {
  tokenPublico: string;
  primeiroNomeCliente: string;
  responsavelCliente?: string | null;
  nomeNegocio: string;
  tipoPessoa?: 'PF' | 'PJ';
  categoria?: string | null;
  slugPublico: string | null;
  endereco: string | null;
  sobre?: SobreProfissionalData | null;
  servico: string;
  nomeProfissional?: string | null;
  tipoAtendimento: 'individual' | 'pacote' | 'retorno';
  formatoAtendimento?: 'presencial' | 'online';
  tipoComunicador?: string | null;
  linkReuniao?: string | null;
  pacoteResumo: { titulo: string; sessoesUtilizadas: number; totalSessoes: number } | null;
  dataHoraInicio: string;
  dataHoraFim?: string;
  status: string;
  confirmadoClienteEm?: string | null;
  antecedenciaCancelamentoHoras: number;
  podeDesmarcar: boolean;
}

export const GerenciarReservaPublicaPage: React.FC = () => {
  const { token } = useParams<{ slug?: string; token: string }>();
  const navigate = useNavigate();

  const [aba, setAba] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [reserva, setReserva] = useState<ReservaDetalhe | null>(null);
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [desmarcando, setDesmarcando] = useState(false);

  const carregar = useCallback(() => {
    if (!token) return;
    setCarregando(true);
    apiFetch<{ reserva: ReservaDetalhe }>(`/api/publico/reserva/${encodeURIComponent(token)}`, {
      skipAuth: true
    })
      .then((res) => setReserva(res.reserva))
      .catch((err: any) => setErro(err?.message || 'Reserva não encontrada.'))
      .finally(() => setCarregando(false));
  }, [token]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const handleConfirmarPresenca = async () => {
    if (!token) return;
    setErro('');
    setConfirmando(true);
    try {
      const res = await apiFetch<{ mensagem: string }>(
        `/api/publico/reserva/${encodeURIComponent(token)}/confirmar`,
        {
          method: 'POST',
          skipAuth: true
        }
      );
      setSucesso(res.mensagem);
      carregar();
    } catch (err: any) {
      setErro(err?.message || 'Não foi possível confirmar presença.');
    } finally {
      setConfirmando(false);
    }
  };

  const handleDesmarcar = async () => {
    if (!token) return;
    setErro('');
    setDesmarcando(true);
    try {
      const res = await apiFetch<{ mensagem: string }>(
        `/api/publico/reserva/${encodeURIComponent(token)}/cancelar`,
        {
          method: 'POST',
          skipAuth: true,
          body: JSON.stringify({ motivo })
        }
      );
      setSucesso(res.mensagem);
      carregar();
    } catch (err: any) {
      setErro(err?.message || 'Não foi possível desmarcar.');
    } finally {
      setDesmarcando(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 5 }}>
      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          {carregando ? (
            <Box textAlign="center" py={4}>
              <CircularProgress />
            </Box>
          ) : (
            <Stack spacing={2}>
              {reserva && (
                <Tabs value={aba} onChange={(_e, v) => setAba(v)}>
                  <Tab label="Minha Reserva" />
                  <Tab label="Sobre" />
                </Tabs>
              )}

              {erro && <Alert severity="error">{erro}</Alert>}
              {sucesso && <Alert severity="success">{sucesso}</Alert>}

              {reserva && aba === 1 ? (
                <SobreProfissionalCard
                  nomeNegocio={reserva.nomeNegocio}
                  tipoPessoa={reserva.tipoPessoa}
                  categoria={reserva.categoria}
                  endereco={reserva.endereco}
                  sobre={reserva.sobre}
                  onAgendarClick={
                    reserva.slugPublico
                      ? () => navigate(`/agendar/${reserva.slugPublico}`)
                      : undefined
                  }
                />
              ) : reserva ? (
                <>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="h5">
                        Olá, {reserva.responsavelCliente || reserva.primeiroNomeCliente}!
                      </Typography>
                      {reserva.responsavelCliente && (
                        <Typography variant="caption" color="text.secondary">
                          Atendimento para: <strong>{reserva.primeiroNomeCliente}</strong>
                        </Typography>
                      )}
                    </Box>
                    <Chip
                      color={reserva.status === 'confirmado' ? 'success' : 'default'}
                      label={reserva.status.replace('_', ' ')}
                    />
                  </Stack>

                  <Box sx={{ bgcolor: '#F8FAFC', p: 2, borderRadius: 2, border: '1px solid #E2E8F0' }}>
                    <Typography variant="subtitle1" fontWeight={700}>
                      {reserva.nomeNegocio}
                    </Typography>
                    {reserva.nomeProfissional && reserva.nomeProfissional !== reserva.nomeNegocio && (
                      <Typography variant="body2">👤 Profissional: {reserva.nomeProfissional}</Typography>
                    )}
                    <Typography variant="body2">Serviço: {reserva.servico}</Typography>
                    <Typography variant="body2">
                      Data:{' '}
                      {new Date(reserva.dataHoraInicio).toLocaleString('pt-BR', {
                        weekday: 'long',
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </Typography>
                    {reserva.formatoAtendimento === 'online' ? (
                      <Stack spacing={1} sx={{ mt: 1 }}>
                        <Chip
                          size="small"
                          color="primary"
                          sx={{ alignSelf: 'flex-start' }}
                          label={`💻 Atendimento Online · ${labelComunicadorOnline(reserva.tipoComunicador)}`}
                        />
                        {reserva.linkReuniao && reserva.status === 'confirmado' && (
                          <Button
                            size="small"
                            variant="contained"
                            href={reserva.linkReuniao}
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{ alignSelf: 'flex-start' }}
                          >
                            🎥 Entrar na Sala ({labelComunicadorOnline(reserva.tipoComunicador)})
                          </Button>
                        )}
                      </Stack>
                    ) : (
                      reserva.endereco && (
                        <Typography variant="body2">📍 Local (Presencial): {reserva.endereco}</Typography>
                      )
                    )}
                    {reserva.tipoAtendimento === 'pacote' && reserva.pacoteResumo && (
                      <Chip
                        size="small"
                        color="secondary"
                        sx={{ mt: 1 }}
                        label={`Pacote: ${reserva.pacoteResumo.titulo} (${reserva.pacoteResumo.sessoesUtilizadas}/${reserva.pacoteResumo.totalSessoes})`}
                      />
                    )}
                    {reserva.tipoAtendimento === 'retorno' && (
                      <Chip
                        size="small"
                        color="info"
                        sx={{ mt: 1 }}
                        label="🔄 Retorno (custo já incluso)"
                      />
                    )}
                    {reserva.status === 'confirmado' && (() => {
                      const fimIso =
                        reserva.dataHoraFim ||
                        new Date(new Date(reserva.dataHoraInicio).getTime() + 60 * 60 * 1000).toISOString();
                      const evento = {
                        titulo: `${reserva.servico} — ${reserva.nomeNegocio}`,
                        dataHoraInicio: reserva.dataHoraInicio,
                        dataHoraFim: fimIso,
                        local:
                          reserva.formatoAtendimento === 'online'
                            ? reserva.linkReuniao || 'Atendimento Online'
                            : reserva.endereco || reserva.nomeNegocio,
                        descricao: [
                          `Local / Profissional: ${reserva.nomeNegocio}`,
                          reserva.nomeProfissional ? `Profissional: ${reserva.nomeProfissional}` : '',
                          `Serviço: ${reserva.servico}`,
                          reserva.linkReuniao ? `Sala Online: ${reserva.linkReuniao}` : '',
                          `Confirmar ou desmarcar: ${window.location.href}`
                        ]
                          .filter(Boolean)
                          .join('\n')
                      };
                      return (
                        <Box sx={{ mt: 1.5, pt: 1.25, borderTop: '1px dashed #CBD5E1' }}>
                          <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                            Salvar lembrete na sua agenda:
                          </Typography>
                          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                            <Button
                              size="small"
                              variant="outlined"
                              href={gerarLinkGoogleCalendarEvento(evento)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              📅 Google Agenda
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              href={gerarLinkOutlookTeamsEvento(evento, false)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              💼 Outlook / Teams
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => baixarArquivoIcsEvento(evento, 'meu-agendamento.ics')}
                            >
                              📥 Baixar (.ics)
                            </Button>
                          </Stack>
                        </Box>
                      );
                    })()}
                  </Box>

                  {reserva.status === 'confirmado' && (
                    reserva.confirmadoClienteEm ? (
                      <Alert severity="success">
                        ✅ Presença confirmada em{' '}
                        {new Date(reserva.confirmadoClienteEm).toLocaleString('pt-BR')}! Te esperamos nesse horário.
                      </Alert>
                    ) : (
                      <Button
                        variant="contained"
                        color="success"
                        size="large"
                        disabled={confirmando}
                        onClick={handleConfirmarPresenca}
                      >
                        {confirmando ? 'Confirmando...' : '✅ Confirmar Minha Presença'}
                      </Button>
                    )
                  )}

                  {reserva.podeDesmarcar ? (
                    <Stack spacing={1.5}>
                      <TextField
                        label="Motivo da desmarcação (opcional)"
                        fullWidth
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                      />
                      <Button
                        variant="outlined"
                        color="error"
                        size="large"
                        disabled={desmarcando}
                        onClick={handleDesmarcar}
                      >
                        {desmarcando ? 'Desmarcando...' : 'Desmarcar Este Horário'}
                      </Button>
                    </Stack>
                  ) : reserva.status === 'confirmado' ? (
                    <Alert severity="info">
                      Prazo mínimo de {reserva.antecedenciaCancelamentoHoras}h para desmarcação online
                      já passou. Fale diretamente com {reserva.nomeNegocio}.
                    </Alert>
                  ) : (
                    reserva.slugPublico && (
                      <Button
                        variant="contained"
                        onClick={() => navigate(`/agendar/${reserva.slugPublico}`)}
                      >
                        Agendar Novo Horário
                      </Button>
                    )
                  )}
                </>
              ) : null}

              {/* Banner Orgânico PLG */}
              <Divider sx={{ my: 1 }} />
              <Box sx={{ bgcolor: '#F0FDFA', p: 2, borderRadius: 2, textAlign: 'center' }}>
                <Typography variant="body2" fontWeight={700} color="primary.dark">
                  ✨ Agendamento organizado com Nesse Horário
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                  Você também atende clientes com hora marcada? Tenha agenda, pacotes e lembretes no
                  WhatsApp em {PUBLIC_DOMAIN}.
                </Typography>
                <Button size="small" variant="contained" onClick={() => navigate('/entrar?modo=cadastro')}>
                  Criar Minha Agenda Agora
                </Button>
              </Box>
            </Stack>
          )}
        </CardContent>
      </Card>
    </Container>
  );
};
