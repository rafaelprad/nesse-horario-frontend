import React, { useMemo, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  IconButton,
  ToggleButtonGroup,
  ToggleButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import TodayIcon from '@mui/icons-material/Today';
import BlockIcon from '@mui/icons-material/Block';
import AddIcon from '@mui/icons-material/Add';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ReplayIcon from '@mui/icons-material/Replay';
import { AgendamentoItem, BloqueioAgendaItem } from '../../services/AgendaService';
import { labelComunicadorOnline } from '../../services/whatsappService';

export const CORES_AGENDAMENTO = [
  { nome: 'Verde-água', hex: '#0F766E' },
  { nome: 'Azul', hex: '#0284C7' },
  { nome: 'Roxo', hex: '#7C3AED' },
  { nome: 'Rosa', hex: '#DB2777' },
  { nome: 'Laranja', hex: '#EA580C' },
  { nome: 'Verde', hex: '#16A34A' },
  { nome: 'Âmbar', hex: '#D97706' },
  { nome: 'Índigo', hex: '#4F46E5' }
];

export const CORES_BLOQUEIO = [
  { nome: 'Vermelho Bloqueio', hex: '#DC2626' },
  { nome: 'Grafite', hex: '#475569' },
  { nome: 'Terracota', hex: '#B45309' },
  { nome: 'Vinho', hex: '#9F1239' },
  { nome: 'Ardósia Escura', hex: '#334155' }
];

const DIAS_CABECALHO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const HORAS_GRADE = Array.from({ length: 15 }, (_, i) => i + 7); // 07:00 às 21:00

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getCorAgendamento(ag: AgendamentoItem): string {
  return ag.corHex || ag.servico?.corHex || '#0F766E';
}

interface AgendaCalendarioViewProps {
  agendamentos: AgendamentoItem[];
  bloqueios: BloqueioAgendaItem[];
  onAbrirNovoAgendamento: (dataIsoLocal?: string) => void;
  onAbrirNovoBloqueio: (dataStr?: string) => void;
  onEnviarWhatsapp: (ag: AgendamentoItem) => void;
  onAtualizarStatus: (id: string, novoStatus: string) => void;
  onAlterarCorAgendamento: (id: string, novaCorHex: string) => void;
  onCancelarSerieRecorrente?: (grupoId: string) => void;
  onAgendarRetorno?: (ag: AgendamentoItem) => void;
  onRemoverBloqueio: (id: string) => void;
}

export const AgendaCalendarioView: React.FC<AgendaCalendarioViewProps> = ({
  agendamentos,
  bloqueios,
  onAbrirNovoAgendamento,
  onAbrirNovoBloqueio,
  onEnviarWhatsapp,
  onAtualizarStatus,
  onAlterarCorAgendamento,
  onCancelarSerieRecorrente,
  onAgendarRetorno,
  onRemoverBloqueio
}) => {
  const [modo, setModo] = useState<'mes' | 'semana'>('mes');
  const [dataRef, setDataRef] = useState<Date>(new Date());
  const [agSelecionado, setAgSelecionado] = useState<AgendamentoItem | null>(null);
  const [bloqSelecionado, setBloqSelecionado] = useState<BloqueioAgendaItem | null>(null);

  const hojeKey = toDateKey(new Date());

  const diasMes = useMemo(() => {
    const ano = dataRef.getFullYear();
    const mes = dataRef.getMonth();
    const primeiroDia = new Date(ano, mes, 1);
    const inicioGrid = new Date(ano, mes, 1 - primeiroDia.getDay());
    return Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(inicioGrid);
      d.setDate(inicioGrid.getDate() + idx);
      return d;
    });
  }, [dataRef]);

  const diasSemana = useMemo(() => {
    const inicio = new Date(dataRef);
    inicio.setDate(dataRef.getDate() - dataRef.getDay());
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(inicio);
      d.setDate(inicio.getDate() + idx);
      return d;
    });
  }, [dataRef]);

  const navegar = (direcao: -1 | 1) => {
    const nova = new Date(dataRef);
    if (modo === 'mes') {
      nova.setMonth(nova.getMonth() + direcao);
    } else {
      nova.setDate(nova.getDate() + direcao * 7);
    }
    setDataRef(nova);
  };

  const obterAgendamentosDoDia = (dateKey: string) =>
    agendamentos.filter((a) => toDateKey(new Date(a.dataHoraInicio)) === dateKey);

  const obterBloqueiosDoDia = (dateKey: string) =>
    bloqueios.filter((b) => {
      const ini = toDateKey(new Date(b.dataHoraInicio));
      const fim = toDateKey(new Date(b.dataHoraFim));
      return dateKey >= ini && dateKey <= fim;
    });

  const tituloPeriodo =
    modo === 'mes'
      ? dataRef.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
      : `${diasSemana[0].toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} — ${diasSemana[6].toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}`;

  return (
    <Box>
      {/* Toolbar do Calendário */}
      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={1.5}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconButton size="small" onClick={() => navegar(-1)}>
                <ChevronLeftIcon />
              </IconButton>
              <Button
                size="small"
                variant="outlined"
                startIcon={<TodayIcon />}
                onClick={() => setDataRef(new Date())}
              >
                Hoje
              </Button>
              <IconButton size="small" onClick={() => navegar(1)}>
                <ChevronRightIcon />
              </IconButton>
              <Typography variant="h6" sx={{ textTransform: 'capitalize', ml: 1 }}>
                {tituloPeriodo}
              </Typography>
            </Stack>

            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Button
                size="small"
                variant="outlined"
                color="error"
                startIcon={<BlockIcon />}
                onClick={() => onAbrirNovoBloqueio(toDateKey(dataRef))}
              >
                Bloquear Horário
              </Button>
              <ToggleButtonGroup
                size="small"
                exclusive
                color="primary"
                value={modo}
                onChange={(_e, v) => v && setModo(v)}
              >
                <ToggleButton value="mes">Mês</ToggleButton>
                <ToggleButton value="semana">Semana</ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* VISÃO MENSAL */}
      {modo === 'mes' && (
        <Card>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
              borderBottom: '1px solid #E2E8F0',
              bgcolor: '#F8FAFC'
            }}
          >
            {DIAS_CABECALHO.map((dia) => (
              <Box key={dia} sx={{ p: 1, textAlign: 'center', fontWeight: 700, fontSize: 13, color: '#475569' }}>
                {dia}
              </Box>
            ))}
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0, 1fr))'
            }}
          >
            {diasMes.map((dia) => {
              const key = toDateKey(dia);
              const mesmoMes = dia.getMonth() === dataRef.getMonth();
              const ehHoje = key === hojeKey;
              const agsDia = obterAgendamentosDoDia(key);
              const bloqsDia = obterBloqueiosDoDia(key);
              const bloqueioDiaInteiro = bloqsDia.find((b) => b.diaInteiro);

              return (
                <Box
                  key={key}
                  sx={{
                    minHeight: { xs: 92, md: 122 },
                    p: 0.75,
                    borderRight: '1px solid #E2E8F0',
                    borderBottom: '1px solid #E2E8F0',
                    bgcolor: bloqueioDiaInteiro
                      ? `${bloqueioDiaInteiro.corHex}14`
                      : ehHoje
                      ? '#F0FDFA'
                      : mesmoMes
                      ? '#FFFFFF'
                      : '#F8FAFC',
                    opacity: mesmoMes ? 1 : 0.55,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 0.5
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: ehHoje ? 900 : 600,
                        bgcolor: ehHoje ? 'primary.main' : 'transparent',
                        color: ehHoje ? '#fff' : 'text.primary',
                        px: ehHoje ? 0.8 : 0.3,
                        py: 0.1,
                        borderRadius: 1.5
                      }}
                    >
                      {dia.getDate()}
                    </Typography>

                    <Stack direction="row" spacing={0.25}>
                      <Tooltip title="Bloquear este dia / horário">
                        <IconButton
                          size="small"
                          sx={{ p: 0.25 }}
                          onClick={() => onAbrirNovoBloqueio(key)}
                        >
                          <BlockIcon sx={{ fontSize: 14, color: '#94A3B8' }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Novo agendamento neste dia">
                        <IconButton
                          size="small"
                          sx={{ p: 0.25 }}
                          onClick={() => onAbrirNovoAgendamento(`${key}T09:00`)}
                        >
                          <AddIcon sx={{ fontSize: 15, color: '#0F766E' }} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Stack>

                  {/* Bloqueios do dia */}
                  {bloqsDia.map((b) => {
                    const horaIni = new Date(b.dataHoraInicio).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit'
                    });
                    const horaFim = new Date(b.dataHoraFim).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit'
                    });
                    return (
                      <Box
                        key={b.id}
                        onClick={() => setBloqSelecionado(b)}
                        sx={{
                          cursor: 'pointer',
                          px: 0.75,
                          py: 0.3,
                          borderRadius: 1,
                          color: '#FFFFFF',
                          fontSize: 11,
                          fontWeight: 700,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          background: `repeating-linear-gradient(45deg, ${b.corHex}, ${b.corHex} 6px, ${b.corHex}CC 6px, ${b.corHex}CC 12px)`
                        }}
                      >
                        🚫 {b.diaInteiro ? `Dia inteiro: ${b.titulo}` : `${horaIni}-${horaFim} ${b.titulo}`}
                      </Box>
                    );
                  })}

                  {/* Agendamentos do dia */}
                  {agsDia.map((ag) => {
                    const cor = getCorAgendamento(ag);
                    const cancelado = ag.status.startsWith('cancelado');
                    const hora = new Date(ag.dataHoraInicio).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit'
                    });
                    return (
                      <Box
                        key={ag.id}
                        onClick={() => setAgSelecionado(ag)}
                        sx={{
                          cursor: 'pointer',
                          px: 0.75,
                          py: 0.3,
                          borderRadius: 1,
                          bgcolor: cor,
                          color: '#FFFFFF',
                          fontSize: 11,
                          fontWeight: 600,
                          opacity: cancelado ? 0.45 : 1,
                          textDecoration: cancelado ? 'line-through' : 'none',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {hora} {ag.formatoAtendimento === 'online' ? '💻 ' : ''}
                        {ag.tipoAtendimento === 'retorno' ? '🔄 ' : ag.grupoRecorrenciaId ? '🔁 ' : ''}
                        {ag.cliente?.nome || 'Cliente'}
                      </Box>
                    );
                  })}
                </Box>
              );
            })}
          </Box>
        </Card>
      )}

      {/* VISÃO SEMANAL POR HORA */}
      {modo === 'semana' && (
        <Card sx={{ overflowX: 'auto' }}>
          <Box sx={{ minWidth: 780 }}>
            {/* Cabeçalho da Semana */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '64px repeat(7, minmax(0, 1fr))',
                borderBottom: '1px solid #E2E8F0',
                bgcolor: '#F8FAFC'
              }}
            >
              <Box sx={{ p: 1 }} />
              {diasSemana.map((d) => {
                const key = toDateKey(d);
                const ehHoje = key === hojeKey;
                return (
                  <Box
                    key={key}
                    sx={{
                      p: 1,
                      textAlign: 'center',
                      borderLeft: '1px solid #E2E8F0',
                      bgcolor: ehHoje ? '#F0FDFA' : 'transparent'
                    }}
                  >
                    <Typography variant="caption" color="text.secondary" display="block">
                      {DIAS_CABECALHO[d.getDay()]}
                    </Typography>
                    <Typography variant="subtitle2" fontWeight={800} color={ehHoje ? 'primary.main' : 'text.primary'}>
                      {d.getDate()}/{d.getMonth() + 1}
                    </Typography>
                  </Box>
                );
              })}
            </Box>

            {/* Faixa de Bloqueios de Dia Inteiro */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '64px repeat(7, minmax(0, 1fr))',
                borderBottom: '1px solid #E2E8F0',
                bgcolor: '#FFFBEB'
              }}
            >
              <Box sx={{ p: 0.75, fontSize: 10, color: '#64748B', fontWeight: 700 }}>Dia todo</Box>
              {diasSemana.map((d) => {
                const key = toDateKey(d);
                const bloqsDiaInteiro = obterBloqueiosDoDia(key).filter((b) => b.diaInteiro);
                return (
                  <Box key={key} sx={{ p: 0.5, borderLeft: '1px solid #E2E8F0' }}>
                    {bloqsDiaInteiro.map((b) => (
                      <Box
                        key={b.id}
                        onClick={() => setBloqSelecionado(b)}
                        sx={{
                          cursor: 'pointer',
                          px: 0.75,
                          py: 0.25,
                          mb: 0.25,
                          borderRadius: 1,
                          bgcolor: b.corHex,
                          color: '#fff',
                          fontSize: 11,
                          fontWeight: 700
                        }}
                      >
                        🚫 {b.titulo}
                      </Box>
                    ))}
                  </Box>
                );
              })}
            </Box>

            {/* Grade Horária (07h às 21h) */}
            {HORAS_GRADE.map((hora) => (
              <Box
                key={hora}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '64px repeat(7, minmax(0, 1fr))',
                  borderBottom: '1px solid #F1F5F9',
                  minHeight: 54
                }}
              >
                <Box sx={{ p: 0.75, fontSize: 11, color: '#64748B', textAlign: 'right', pr: 1.5 }}>
                  {String(hora).padStart(2, '0')}:00
                </Box>
                {diasSemana.map((d) => {
                  const key = toDateKey(d);
                  const agsHora = obterAgendamentosDoDia(key).filter(
                    (a) => new Date(a.dataHoraInicio).getHours() === hora
                  );
                  const bloqsHora = obterBloqueiosDoDia(key).filter((b) => {
                    if (b.diaInteiro) return false;
                    const hIni = new Date(b.dataHoraInicio).getHours();
                    const hFim = new Date(b.dataHoraFim).getHours();
                    const mFim = new Date(b.dataHoraFim).getMinutes();
                    return hora >= hIni && (hora < hFim || (hora === hFim && mFim > 0));
                  });

                  return (
                    <Box
                      key={key}
                      onClick={(e) => {
                        if (e.target === e.currentTarget) {
                          onAbrirNovoAgendamento(`${key}T${String(hora).padStart(2, '0')}:00`);
                        }
                      }}
                      sx={{
                        p: 0.4,
                        borderLeft: '1px solid #E2E8F0',
                        cursor: 'pointer',
                        '&:hover': { bgcolor: '#F8FAFC' },
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 0.4
                      }}
                    >
                      {bloqsHora.map((b) => (
                        <Box
                          key={b.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setBloqSelecionado(b);
                          }}
                          sx={{
                            px: 0.75,
                            py: 0.4,
                            borderRadius: 1,
                            color: '#fff',
                            fontSize: 11,
                            fontWeight: 700,
                            background: `repeating-linear-gradient(45deg, ${b.corHex}, ${b.corHex} 6px, ${b.corHex}CC 6px, ${b.corHex}CC 12px)`
                          }}
                        >
                          🚫 {b.titulo}
                        </Box>
                      ))}

                      {agsHora.map((ag) => {
                        const cor = getCorAgendamento(ag);
                        const cancelado = ag.status.startsWith('cancelado');
                        const hStr = new Date(ag.dataHoraInicio).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit'
                        });
                        return (
                          <Box
                            key={ag.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setAgSelecionado(ag);
                            }}
                            sx={{
                              px: 0.75,
                              py: 0.5,
                              borderRadius: 1.2,
                              bgcolor: cor,
                              color: '#fff',
                              fontSize: 11.5,
                              fontWeight: 600,
                              opacity: cancelado ? 0.45 : 1,
                              textDecoration: cancelado ? 'line-through' : 'none'
                            }}
                          >
                            {hStr} · {ag.formatoAtendimento === 'online' ? '💻 ' : ''}
                            {ag.tipoAtendimento === 'retorno' ? '🔄 ' : ag.grupoRecorrenciaId ? '🔁 ' : ''}
                            {ag.cliente?.nome || 'Cliente'}
                            {ag.tipoAtendimento === 'pacote' ? ' 🎟️' : ''}
                          </Box>
                        );
                      })}
                    </Box>
                  );
                })}
              </Box>
            ))}
          </Box>
        </Card>
      )}

      {/* MODAL DETALHE DO AGENDAMENTO (Com troca rápida de cor + WhatsApp) */}
      <Dialog open={Boolean(agSelecionado)} onClose={() => setAgSelecionado(null)} fullWidth maxWidth="xs">
        {agSelecionado && (
          <>
            <DialogTitle sx={{ borderLeft: `6px solid ${getCorAgendamento(agSelecionado)}` }}>
              {agSelecionado.cliente?.nome || 'Cliente'}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={1.5} sx={{ mt: 1 }}>
                <Typography variant="body2">
                  <strong>Data/Hora:</strong>{' '}
                  {new Date(agSelecionado.dataHoraInicio).toLocaleString('pt-BR', {
                    weekday: 'short',
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </Typography>
                <Typography variant="body2">
                  <strong>Serviço:</strong> {agSelecionado.servico?.nome || 'Atendimento'}
                </Typography>
                {agSelecionado.profissional?.nome && (
                  <Typography variant="body2">
                    <strong>Profissional / Agenda:</strong> {agSelecionado.profissional.nome}
                  </Typography>
                )}
                {agSelecionado.cliente?.responsavel && (
                  <Typography variant="body2">
                    <strong>Responsável:</strong> {agSelecionado.cliente.responsavel}
                  </Typography>
                )}
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Chip
                    size="small"
                    label={
                      agSelecionado.tipoAtendimento === 'pacote'
                        ? `Pacote (${agSelecionado.pacote?.sessoesUtilizadas ?? 0}/${agSelecionado.pacote?.totalSessoes ?? 0})`
                        : agSelecionado.tipoAtendimento === 'retorno'
                        ? '🔄 Retorno (Custo Incluso)'
                        : 'Individual'
                    }
                    color={
                      agSelecionado.tipoAtendimento === 'pacote'
                        ? 'secondary'
                        : agSelecionado.tipoAtendimento === 'retorno'
                        ? 'info'
                        : 'default'
                    }
                  />
                  <Chip
                    size="small"
                    label={
                      agSelecionado.formatoAtendimento === 'online'
                        ? `💻 Online · ${labelComunicadorOnline(agSelecionado.tipoComunicador)}`
                        : '🏢 Presencial'
                    }
                    variant="outlined"
                    color={agSelecionado.formatoAtendimento === 'online' ? 'primary' : 'default'}
                  />
                  <Chip size="small" label={agSelecionado.status.replace('_', ' ')} />
                  {agSelecionado.confirmadoClienteEm && !agSelecionado.status.startsWith('cancelado') && (
                    <Chip size="small" color="success" variant="outlined" label="✅ Presença confirmada" />
                  )}
                  {agSelecionado.grupoRecorrenciaId && (
                    <Chip
                      size="small"
                      color="info"
                      label={`🔁 Repetição ${agSelecionado.recorrenciaIndice || ''}/${agSelecionado.recorrenciaTotal || ''}`}
                    />
                  )}
                </Stack>

                {agSelecionado.formatoAtendimento === 'online' && agSelecionado.linkReuniao && (
                  <Button
                    size="small"
                    variant="outlined"
                    href={agSelecionado.linkReuniao}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    🎥 Abrir no {labelComunicadorOnline(agSelecionado.tipoComunicador)}
                  </Button>
                )}

                <Box sx={{ pt: 1 }}>
                  <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                    Cor deste agendamento no calendário:
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {CORES_AGENDAMENTO.map((c) => {
                      const ativa = getCorAgendamento(agSelecionado).toLowerCase() === c.hex.toLowerCase();
                      return (
                        <Tooltip title={c.nome} key={c.hex}>
                          <Box
                            onClick={() => {
                              onAlterarCorAgendamento(agSelecionado.id, c.hex);
                              setAgSelecionado({ ...agSelecionado, corHex: c.hex });
                            }}
                            sx={{
                              width: 26,
                              height: 26,
                              borderRadius: '50%',
                              bgcolor: c.hex,
                              cursor: 'pointer',
                              border: ativa ? '3px solid #0F172A' : '2px solid #FFFFFF',
                              boxShadow: '0 0 0 1px #CBD5E1'
                            }}
                          />
                        </Tooltip>
                      );
                    })}
                  </Stack>
                </Box>
              </Stack>
            </DialogContent>
            <DialogActions sx={{ flexWrap: 'wrap', gap: 1, p: 2 }}>
              <Button
                size="small"
                variant="contained"
                sx={{ bgcolor: '#16A34A', '&:hover': { bgcolor: '#15803D' } }}
                startIcon={<WhatsAppIcon />}
                onClick={() => onEnviarWhatsapp(agSelecionado)}
              >
                WhatsApp
              </Button>
              {onAgendarRetorno && agSelecionado.tipoAtendimento !== 'retorno' && !agSelecionado.status.startsWith('cancelado') && (
                <Button
                  size="small"
                  variant="outlined"
                  color="info"
                  startIcon={<ReplayIcon />}
                  onClick={() => {
                    onAgendarRetorno(agSelecionado);
                    setAgSelecionado(null);
                  }}
                >
                  Agendar Retorno
                </Button>
              )}
              {!agSelecionado.status.startsWith('cancelado') && agSelecionado.status !== 'concluido' && (
                <>
                  <Button
                    size="small"
                    color="success"
                    startIcon={<CheckCircleIcon />}
                    onClick={() => {
                      onAtualizarStatus(agSelecionado.id, 'concluido');
                      setAgSelecionado(null);
                    }}
                  >
                    Concluir
                  </Button>
                  <Button
                    size="small"
                    color="error"
                    startIcon={<CancelIcon />}
                    onClick={() => {
                      onAtualizarStatus(agSelecionado.id, 'cancelado_proprietario');
                      setAgSelecionado(null);
                    }}
                  >
                    Cancelar
                  </Button>
                  {agSelecionado.grupoRecorrenciaId && onCancelarSerieRecorrente && (
                    <Button
                      size="small"
                      color="error"
                      variant="outlined"
                      onClick={() => {
                        onCancelarSerieRecorrente(agSelecionado.grupoRecorrenciaId!);
                        setAgSelecionado(null);
                      }}
                    >
                      Cancelar Série
                    </Button>
                  )}
                </>
              )}
              <Button size="small" onClick={() => setAgSelecionado(null)}>
                Fechar
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* MODAL DETALHE DO BLOQUEIO */}
      <Dialog open={Boolean(bloqSelecionado)} onClose={() => setBloqSelecionado(null)} fullWidth maxWidth="xs">
        {bloqSelecionado && (
          <>
            <DialogTitle sx={{ borderLeft: `6px solid ${bloqSelecionado.corHex}` }}>
              🚫 {bloqSelecionado.titulo}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={1} sx={{ mt: 1 }}>
                <Chip
                  size="small"
                  sx={{ alignSelf: 'flex-start', bgcolor: bloqSelecionado.corHex, color: '#fff' }}
                  label={bloqSelecionado.diaInteiro ? 'Bloqueio do Dia Inteiro' : 'Bloqueio por Faixa Horária'}
                />
                <Typography variant="body2">
                  <strong>Início:</strong> {new Date(bloqSelecionado.dataHoraInicio).toLocaleString('pt-BR')}
                </Typography>
                <Typography variant="body2">
                  <strong>Fim:</strong> {new Date(bloqSelecionado.dataHoraFim).toLocaleString('pt-BR')}
                </Typography>
                {bloqSelecionado.observacoes && (
                  <Typography variant="body2" color="text.secondary">
                    {bloqSelecionado.observacoes}
                  </Typography>
                )}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button
                color="error"
                startIcon={<DeleteOutlineIcon />}
                onClick={() => {
                  onRemoverBloqueio(bloqSelecionado.id);
                  setBloqSelecionado(null);
                }}
              >
                Remover Bloqueio
              </Button>
              <Button onClick={() => setBloqSelecionado(null)}>Fechar</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};
