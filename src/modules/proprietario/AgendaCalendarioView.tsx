import React, { useCallback, useMemo, useState } from 'react';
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
  Tooltip,
  Divider,
  useTheme,
  useMediaQuery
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
import EditCalendarIcon from '@mui/icons-material/EditCalendar';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import ViewAgendaIcon from '@mui/icons-material/ViewAgenda';
import CalendarViewWeekIcon from '@mui/icons-material/CalendarViewWeek';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ViewDayIcon from '@mui/icons-material/ViewDay';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { AgendamentoItem, BloqueioAgendaItem } from '../../services/AgendaService';
import { labelComunicadorOnline } from '../../services/whatsappService';
import {
  baixarArquivoIcsEvento,
  gerarLinkGoogleCalendarEvento,
  gerarLinkOutlookTeamsEvento
} from '../../services/calendarLinks';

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
const DIAS_SEMANA_COMPLETO = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado'
];
const PASSOS_GRADE_MIN = [15, 30, 60] as const;

const NIVEIS_ZOOM_DIA = [
  { nivel: 0, rotulo: '100%', descricao: 'Compacto', alturaPx: 54 },
  { nivel: 1, rotulo: '150%', descricao: 'Ampliado', alturaPx: 84 },
  { nivel: 2, rotulo: '200%', descricao: 'Super Zoom', alturaPx: 124 }
] as const;

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

function formatarHora(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function minutosDoDia(d: Date): number {
  return d.getHours() * 60 + d.getMinutes();
}

function formatarMinutosDoDia(totalMin: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMin));
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function gerarSlotsMinutos(horaInicio: number, horaFimInclusiva: number, passoMin: number): number[] {
  const slots: number[] = [];
  const inicio = Math.max(0, horaInicio) * 60;
  const fim = Math.min(23, horaFimInclusiva) * 60 + 59;
  for (let m = inicio; m <= fim; m += passoMin) {
    slots.push(m);
  }
  return slots;
}

function formatarDuracaoAgendamento(inicioIso: string, fimIso: string): string {
  const diffMin = Math.round((new Date(fimIso).getTime() - new Date(inicioIso).getTime()) / 60000);
  if (isNaN(diffMin) || diffMin <= 0) return '';
  if (diffMin < 60) return `${diffMin} min`;
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

function getCorAgendamento(ag: AgendamentoItem): string {
  return ag.corHex || ag.servico?.corHex || '#0F766E';
}

interface AgendaCalendarioViewProps {
  agendamentos: AgendamentoItem[];
  bloqueios: BloqueioAgendaItem[];
  duracaoMinimaPadrao?: number;
  onAbrirNovoAgendamento: (dataIsoLocal?: string) => void;
  onAbrirNovoBloqueio: (dataStr?: string) => void;
  onEnviarWhatsapp: (ag: AgendamentoItem) => void;
  onAtualizarStatus: (id: string, novoStatus: string) => void;
  onAlterarCorAgendamento: (id: string, novaCorHex: string) => void;
  onCancelarSerieRecorrente?: (grupoId: string) => void;
  onAgendarRetorno?: (ag: AgendamentoItem) => void;
  onEditarAgendamento?: (ag: AgendamentoItem) => void;
  onRemoverBloqueio: (id: string) => void;
}

export const AgendaCalendarioView: React.FC<AgendaCalendarioViewProps> = ({
  agendamentos,
  bloqueios,
  duracaoMinimaPadrao = 30,
  onAbrirNovoAgendamento,
  onAbrirNovoBloqueio,
  onEnviarWhatsapp,
  onAtualizarStatus,
  onAlterarCorAgendamento,
  onCancelarSerieRecorrente,
  onAgendarRetorno,
  onEditarAgendamento,
  onRemoverBloqueio
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const hoje = new Date();
  const hojeKey = toDateKey(hoje);
  const minutosAtuaisHoje = minutosDoDia(hoje);

  const [modo, setModo] = useState<'mes' | 'semana' | 'dia'>('mes');
  const [layoutSemanaPreferido, setLayoutSemanaPreferido] = useState<'auto' | 'vertical' | 'grade'>('auto');
  const [passoGradePreferido, setPassoGradePreferido] = useState<'auto' | 15 | 30 | 60>('auto');
  const [zoomDiaNivel, setZoomDiaNivel] = useState<number>(1);
  const [dataRef, setDataRef] = useState<Date>(new Date());
  const [diaSelecionadoKey, setDiaSelecionadoKey] = useState<string>(hojeKey);
  const [agSelecionado, setAgSelecionado] = useState<AgendamentoItem | null>(null);
  const [bloqSelecionado, setBloqSelecionado] = useState<BloqueioAgendaItem | null>(null);

  const layoutSemanaEfetivo: 'vertical' | 'grade' =
    layoutSemanaPreferido === 'auto' ? (isMobile ? 'vertical' : 'grade') : layoutSemanaPreferido;

  const passoDiaEfetivo: 15 | 30 | 60 =
    passoGradePreferido === 'auto'
      ? duracaoMinimaPadrao <= 20
        ? 15
        : 30
      : passoGradePreferido;

  const passoSemanaEfetivo: 15 | 30 | 60 =
    passoGradePreferido === 'auto'
      ? duracaoMinimaPadrao <= 20
        ? 15
        : duracaoMinimaPadrao <= 45
        ? 30
        : 60
      : passoGradePreferido;

  const zoomConfig = NIVEIS_ZOOM_DIA[zoomDiaNivel] || NIVEIS_ZOOM_DIA[1];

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
    } else if (modo === 'semana') {
      nova.setDate(nova.getDate() + direcao * 7);
    } else {
      nova.setDate(nova.getDate() + direcao);
      setDiaSelecionadoKey(toDateKey(nova));
    }
    setDataRef(nova);
  };

  const irParaHoje = () => {
    const agora = new Date();
    setDataRef(agora);
    setDiaSelecionadoKey(toDateKey(agora));
  };

  const abrirZoomDia = (dia: Date | string) => {
    const d = typeof dia === 'string' ? fromDateKey(dia) : new Date(dia);
    setDataRef(d);
    setDiaSelecionadoKey(toDateKey(d));
    setModo('dia');
  };

  const obterAgendamentosDoDia = useCallback(
    (dateKey: string) =>
      agendamentos
        .filter((a) => toDateKey(new Date(a.dataHoraInicio)) === dateKey)
        .sort((a, b) => new Date(a.dataHoraInicio).getTime() - new Date(b.dataHoraInicio).getTime()),
    [agendamentos]
  );

  const obterBloqueiosDoDia = useCallback(
    (dateKey: string) =>
      bloqueios
        .filter((b) => {
          const ini = toDateKey(new Date(b.dataHoraInicio));
          const fim = toDateKey(new Date(b.dataHoraFim));
          return dateKey >= ini && dateKey <= fim;
        })
        .sort((a, b) => new Date(a.dataHoraInicio).getTime() - new Date(b.dataHoraInicio).getTime()),
    [bloqueios]
  );

  const dataAtivaKey = modo === 'mes' ? diaSelecionadoKey : toDateKey(dataRef);
  const diaSelecionadoDate = useMemo(() => fromDateKey(diaSelecionadoKey), [diaSelecionadoKey]);

  const diaZoomKey = toDateKey(dataRef);
  const agsDiaZoom = useMemo(() => obterAgendamentosDoDia(diaZoomKey), [obterAgendamentosDoDia, diaZoomKey]);
  const bloqsDiaZoom = useMemo(() => obterBloqueiosDoDia(diaZoomKey), [obterBloqueiosDoDia, diaZoomKey]);

  const slotsDiaZoom = useMemo(() => {
    let minH = 7;
    let maxH = 21;
    agsDiaZoom.forEach((a) => {
      const hIni = new Date(a.dataHoraInicio).getHours();
      const hFim = new Date(a.dataHoraFim).getHours();
      if (hIni < minH) minH = hIni;
      if (hFim > maxH) maxH = Math.min(23, hFim);
    });
    bloqsDiaZoom.forEach((b) => {
      if (b.diaInteiro) return;
      const hIni = new Date(b.dataHoraInicio).getHours();
      const hFim = new Date(b.dataHoraFim).getHours();
      if (hIni < minH) minH = hIni;
      if (hFim > maxH) maxH = Math.min(23, hFim);
    });
    return gerarSlotsMinutos(minH, maxH, passoDiaEfetivo);
  }, [agsDiaZoom, bloqsDiaZoom, passoDiaEfetivo]);

  const slotsSemanaGrade = useMemo(
    () => gerarSlotsMinutos(7, 21, passoSemanaEfetivo),
    [passoSemanaEfetivo]
  );

  const tituloPeriodo =
    modo === 'mes'
      ? dataRef.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
      : modo === 'semana'
      ? `${diasSemana[0].toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} — ${diasSemana[6].toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}`
      : dataRef.toLocaleDateString('pt-BR', {
          weekday: isMobile ? 'short' : 'long',
          day: '2-digit',
          month: isMobile ? 'short' : 'long',
          year: 'numeric'
        });

  const renderCartaoAgendamentoDetalhado = (ag: AgendamentoItem, compacto = false) => {
    const cor = getCorAgendamento(ag);
    const cancelado = ag.status.startsWith('cancelado');
    const horaIni = formatarHora(ag.dataHoraInicio);
    const horaFim = formatarHora(ag.dataHoraFim);

    return (
      <Box
        key={ag.id}
        onClick={() => setAgSelecionado(ag)}
        sx={{
          cursor: 'pointer',
          p: compacto ? 1 : 1.25,
          borderRadius: 1.5,
          border: '1px solid #E2E8F0',
          borderLeft: `5px solid ${cor}`,
          bgcolor: cancelado ? '#F8FAFC' : '#FFFFFF',
          opacity: cancelado ? 0.55 : 1,
          transition: 'box-shadow 0.15s ease, transform 0.12s ease',
          '&:hover': { boxShadow: '0 2px 8px rgba(15,23,42,0.08)' },
          '&:active': { transform: 'scale(0.995)' }
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Stack direction="row" alignItems="center" spacing={0.75} flexWrap="wrap" useFlexGap>
              <Chip
                size="small"
                icon={<AccessTimeIcon sx={{ fontSize: '14px !important', color: '#fff !important' }} />}
                label={`${horaIni}–${horaFim}`}
                sx={{
                  height: 22,
                  fontSize: 11.5,
                  fontWeight: 700,
                  bgcolor: cor,
                  color: '#FFFFFF'
                }}
              />
              <Typography
                variant="subtitle2"
                sx={{
                  fontWeight: 700,
                  textDecoration: cancelado ? 'line-through' : 'none',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {ag.cliente?.nome || 'Cliente'}
              </Typography>
            </Stack>

            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.4 }}>
              {ag.servico?.nome || 'Atendimento'}
              {ag.profissional?.nome ? ` · ${ag.profissional.nome}` : ''}
              {ag.cliente?.responsavel ? ` · Resp.: ${ag.cliente.responsavel}` : ''}
            </Typography>

            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mt: 0.6 }}>
              {ag.formatoAtendimento === 'online' && (
                <Chip
                  size="small"
                  variant="outlined"
                  color="primary"
                  label={`💻 ${labelComunicadorOnline(ag.tipoComunicador)}`}
                  sx={{ height: 20, fontSize: 10.5 }}
                />
              )}
              {ag.tipoAtendimento === 'retorno' && (
                <Chip size="small" color="info" label="🔄 Retorno" sx={{ height: 20, fontSize: 10.5 }} />
              )}
              {ag.tipoAtendimento === 'pacote' && (
                <Chip size="small" color="secondary" label="🎟️ Pacote" sx={{ height: 20, fontSize: 10.5 }} />
              )}
              {ag.grupoRecorrenciaId && (
                <Chip
                  size="small"
                  variant="outlined"
                  color="info"
                  label={`🔁 ${ag.recorrenciaIndice || ''}/${ag.recorrenciaTotal || ''}`}
                  sx={{ height: 20, fontSize: 10.5 }}
                />
              )}
              {ag.confirmadoClienteEm && !cancelado && (
                <Chip
                  size="small"
                  color="success"
                  variant="outlined"
                  label="✅ Confirmado"
                  sx={{ height: 20, fontSize: 10.5 }}
                />
              )}
              {cancelado && (
                <Chip size="small" color="error" variant="outlined" label="Cancelado" sx={{ height: 20, fontSize: 10.5 }} />
              )}
            </Stack>
          </Box>

          {!cancelado && (
            <Tooltip title="Enviar lembrete no WhatsApp">
              <IconButton
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  onEnviarWhatsapp(ag);
                }}
                sx={{
                  bgcolor: '#DCFCE7',
                  color: '#15803D',
                  '&:hover': { bgcolor: '#BBF7D0' },
                  width: 34,
                  height: 34,
                  flexShrink: 0
                }}
              >
                <WhatsAppIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      </Box>
    );
  };

  const renderCartaoBloqueioDetalhado = (b: BloqueioAgendaItem) => (
    <Box
      key={b.id}
      onClick={() => setBloqSelecionado(b)}
      sx={{
        cursor: 'pointer',
        px: 1.25,
        py: 0.9,
        borderRadius: 1.5,
        color: '#FFFFFF',
        fontSize: 12.5,
        fontWeight: 700,
        background: `repeating-linear-gradient(45deg, ${b.corHex}, ${b.corHex} 8px, ${b.corHex}CC 8px, ${b.corHex}CC 16px)`
      }}
    >
      🚫{' '}
      {b.diaInteiro
        ? `Dia inteiro: ${b.titulo}`
        : `${formatarHora(b.dataHoraInicio)}–${formatarHora(b.dataHoraFim)} · ${b.titulo}`}
    </Box>
  );

  const agsDiaSelecionado = useMemo(
    () => obterAgendamentosDoDia(diaSelecionadoKey),
    [obterAgendamentosDoDia, diaSelecionadoKey]
  );
  const bloqsDiaSelecionado = useMemo(
    () => obterBloqueiosDoDia(diaSelecionadoKey),
    [obterBloqueiosDoDia, diaSelecionadoKey]
  );

  return (
    <Box>
      {/* Toolbar do Calendário */}
      <Card sx={{ mb: 2 }}>
        <CardContent sx={{ py: 1.5, px: { xs: 1.5, sm: 2 }, '&:last-child': { pb: 1.5 } }}>
          <Stack spacing={1.5}>
            {/* Linha 1: Navegação e Título */}
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              justifyContent="space-between"
              alignItems={{ xs: 'stretch', md: 'center' }}
              spacing={1.25}
            >
              <Stack direction="row" alignItems="center" spacing={0.75} justifyContent="space-between">
                <Stack direction="row" alignItems="center" spacing={0.5}>
                  <IconButton
                    size={isMobile ? 'medium' : 'small'}
                    onClick={() => navegar(-1)}
                    aria-label="Período anterior"
                  >
                    <ChevronLeftIcon />
                  </IconButton>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<TodayIcon />}
                    onClick={irParaHoje}
                  >
                    Hoje
                  </Button>
                  <IconButton
                    size={isMobile ? 'medium' : 'small'}
                    onClick={() => navegar(1)}
                    aria-label="Próximo período"
                  >
                    <ChevronRightIcon />
                  </IconButton>
                </Stack>

                <Typography
                  variant={isMobile ? 'subtitle1' : 'h6'}
                  fontWeight={700}
                  sx={{ textTransform: 'capitalize', ml: 1, flex: 1, textAlign: { xs: 'right', md: 'left' } }}
                >
                  {tituloPeriodo}
                </Typography>
              </Stack>

              {/* Seletor de Modo: Mês | Semana | Dia (Zoom) */}
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                justifyContent={{ xs: 'space-between', md: 'flex-end' }}
                flexWrap="wrap"
                useFlexGap
              >
                <ToggleButtonGroup
                  size="small"
                  exclusive
                  color="primary"
                  fullWidth={isMobile}
                  value={modo}
                  onChange={(_e, v) => {
                    if (!v) return;
                    if (v === 'dia' && modo === 'mes') {
                      setDataRef(fromDateKey(diaSelecionadoKey));
                    }
                    setModo(v);
                  }}
                >
                  <ToggleButton value="mes" sx={{ gap: 0.5, px: { xs: 1.25, sm: 1.5 } }}>
                    <CalendarMonthIcon fontSize="small" />
                    Mês
                  </ToggleButton>
                  <ToggleButton value="semana" sx={{ gap: 0.5, px: { xs: 1.25, sm: 1.5 } }}>
                    <ViewAgendaIcon fontSize="small" />
                    Semana
                  </ToggleButton>
                  <ToggleButton value="dia" sx={{ gap: 0.5, px: { xs: 1.25, sm: 1.5 } }}>
                    <ViewDayIcon fontSize="small" />
                    Dia
                  </ToggleButton>
                </ToggleButtonGroup>

                {!isMobile && (
                  <>
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<AddIcon />}
                      onClick={() => onAbrirNovoAgendamento(`${dataAtivaKey}T09:00`)}
                    >
                      Agendar
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="error"
                      startIcon={<BlockIcon />}
                      onClick={() => onAbrirNovoBloqueio(dataAtivaKey)}
                    >
                      Bloquear
                    </Button>
                  </>
                )}
              </Stack>
            </Stack>

            {/* Sub-barra contextual: Layout da Semana OU Zoom do Dia + Ações Mobile */}
            {(modo === 'semana' || modo === 'dia' || isMobile) && (
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'stretch', sm: 'center' }}
                spacing={1}
                sx={{ pt: 0.5, borderTop: '1px dashed #E2E8F0' }}
              >
                {modo === 'semana' && (
                  <Stack direction="row" alignItems="center" spacing={1} justifyContent="space-between">
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      Formato da semana:
                    </Typography>
                    <ToggleButtonGroup
                      size="small"
                      exclusive
                      color="primary"
                      value={layoutSemanaEfetivo}
                      onChange={(_e, v) => v && setLayoutSemanaPreferido(v)}
                    >
                      <ToggleButton value="vertical" sx={{ gap: 0.5, py: 0.4, px: 1.2 }}>
                        <ViewAgendaIcon sx={{ fontSize: 16 }} />
                        Vertical
                      </ToggleButton>
                      <ToggleButton value="grade" sx={{ gap: 0.5, py: 0.4, px: 1.2 }}>
                        <CalendarViewWeekIcon sx={{ fontSize: 16 }} />
                        Grade
                      </ToggleButton>
                    </ToggleButtonGroup>
                  </Stack>
                )}

                {modo === 'dia' && (
                  <Stack direction="row" alignItems="center" spacing={0.75} justifyContent="space-between">
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      Zoom do dia:
                    </Typography>
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <IconButton
                        size="small"
                        disabled={zoomDiaNivel <= 0}
                        onClick={() => setZoomDiaNivel((z) => Math.max(0, z - 1))}
                        sx={{ border: '1px solid #CBD5E1' }}
                        aria-label="Diminuir zoom"
                      >
                        <ZoomOutIcon fontSize="small" />
                      </IconButton>
                      <Chip
                        size="small"
                        color="primary"
                        variant="outlined"
                        label={`${zoomConfig.rotulo} · ${zoomConfig.descricao}`}
                        sx={{ fontWeight: 700, minWidth: 118 }}
                      />
                      <IconButton
                        size="small"
                        disabled={zoomDiaNivel >= NIVEIS_ZOOM_DIA.length - 1}
                        onClick={() => setZoomDiaNivel((z) => Math.min(NIVEIS_ZOOM_DIA.length - 1, z + 1))}
                        sx={{ border: '1px solid #CBD5E1' }}
                        aria-label="Aumentar zoom"
                      >
                        <ZoomInIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Stack>
                )}

                {modo === 'mes' && isMobile && (
                  <Typography variant="caption" color="text.secondary">
                    Toque em um dia para ver os detalhes abaixo ou dê <strong>Zoom no Dia</strong>.
                  </Typography>
                )}

                {isMobile && modo !== 'mes' && (
                  <Stack direction="row" spacing={1}>
                    <Button
                      fullWidth
                      size="medium"
                      variant="contained"
                      startIcon={<AddIcon />}
                      onClick={() => onAbrirNovoAgendamento(`${dataAtivaKey}T09:00`)}
                    >
                      Agendar
                    </Button>
                    <Button
                      fullWidth
                      size="medium"
                      variant="outlined"
                      color="error"
                      startIcon={<BlockIcon />}
                      onClick={() => onAbrirNovoBloqueio(dataAtivaKey)}
                    >
                      Bloquear
                    </Button>
                  </Stack>
                )}
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* ===================================================================== */}
      {/* VISÃO MENSAL                                                          */}
      {/* ===================================================================== */}
      {modo === 'mes' && (
        <Stack spacing={2}>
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
                <Box
                  key={dia}
                  sx={{
                    py: { xs: 0.75, md: 1 },
                    px: 0.5,
                    textAlign: 'center',
                    fontWeight: 700,
                    fontSize: { xs: 11.5, md: 13 },
                    color: '#475569'
                  }}
                >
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
                const ehSelecionado = key === diaSelecionadoKey;
                const agsDia = obterAgendamentosDoDia(key);
                const bloqsDia = obterBloqueiosDoDia(key);
                const bloqueioDiaInteiro = bloqsDia.find((b) => b.diaInteiro);

                // LAYOUT MOBILE: Célula limpa e clicável (sem botões microscópicos "+" e "🚫")
                if (isMobile) {
                  return (
                    <Box
                      key={key}
                      onClick={() => {
                        if (ehSelecionado) {
                          abrirZoomDia(dia);
                        } else {
                          setDiaSelecionadoKey(key);
                        }
                      }}
                      sx={{
                        minHeight: 62,
                        p: 0.5,
                        cursor: 'pointer',
                        borderRight: '1px solid #E2E8F0',
                        borderBottom: '1px solid #E2E8F0',
                        bgcolor: ehSelecionado
                          ? '#CCFBF1'
                          : bloqueioDiaInteiro
                          ? `${bloqueioDiaInteiro.corHex}18`
                          : ehHoje
                          ? '#F0FDFA'
                          : mesmoMes
                          ? '#FFFFFF'
                          : '#F8FAFC',
                        outline: ehSelecionado ? '2px solid #0F766E' : 'none',
                        outlineOffset: '-2px',
                        opacity: mesmoMes ? 1 : 0.45,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        userSelect: 'none',
                        WebkitTapHighlightColor: 'transparent'
                      }}
                    >
                      <Box
                        sx={{
                          width: 26,
                          height: 26,
                          borderRadius: '50%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          bgcolor: ehHoje ? 'primary.main' : 'transparent',
                          color: ehHoje ? '#FFFFFF' : 'text.primary',
                          fontWeight: ehHoje || ehSelecionado ? 800 : 600,
                          fontSize: 13
                        }}
                      >
                        {dia.getDate()}
                      </Box>

                      {/* Indicadores visuais limpos (bolinhas coloridas + badge) */}
                      <Stack
                        direction="row"
                        spacing={0.35}
                        alignItems="center"
                        justifyContent="center"
                        flexWrap="wrap"
                        sx={{ minHeight: 16, width: '100%' }}
                      >
                        {bloqsDia.length > 0 && (
                          <Box
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: '2px',
                              bgcolor: bloqsDia[0].corHex || '#DC2626'
                            }}
                          />
                        )}
                        {agsDia.slice(0, 3).map((ag) => (
                          <Box
                            key={ag.id}
                            sx={{
                              width: 7,
                              height: 7,
                              borderRadius: '50%',
                              bgcolor: getCorAgendamento(ag),
                              opacity: ag.status.startsWith('cancelado') ? 0.35 : 1
                            }}
                          />
                        ))}
                        {agsDia.length > 3 && (
                          <Typography sx={{ fontSize: 9.5, fontWeight: 800, color: '#0F766E', lineHeight: 1 }}>
                            +{agsDia.length - 3}
                          </Typography>
                        )}
                      </Stack>
                    </Box>
                  );
                }

                // LAYOUT DESKTOP: Células completas com botão de Zoom + ações confortáveis
                return (
                  <Box
                    key={key}
                    onClick={(e) => {
                      if (e.target === e.currentTarget) {
                        setDiaSelecionadoKey(key);
                      }
                    }}
                    sx={{
                      minHeight: 124,
                      p: 0.75,
                      borderRight: '1px solid #E2E8F0',
                      borderBottom: '1px solid #E2E8F0',
                      bgcolor: bloqueioDiaInteiro
                        ? `${bloqueioDiaInteiro.corHex}14`
                        : ehSelecionado
                        ? '#F0FDFA'
                        : ehHoje
                        ? '#F0FDFA'
                        : mesmoMes
                        ? '#FFFFFF'
                        : '#F8FAFC',
                      outline: ehSelecionado ? '2px solid #0F766E' : 'none',
                      outlineOffset: '-2px',
                      opacity: mesmoMes ? 1 : 0.55,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.5
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Tooltip title="Dar zoom neste dia">
                        <Button
                          size="small"
                          onClick={() => abrirZoomDia(dia)}
                          sx={{
                            minWidth: 28,
                            px: 0.75,
                            py: 0.15,
                            borderRadius: 1.5,
                            fontSize: 12.5,
                            fontWeight: ehHoje ? 900 : 700,
                            bgcolor: ehHoje ? 'primary.main' : 'transparent',
                            color: ehHoje ? '#fff' : 'text.primary',
                            '&:hover': {
                              bgcolor: ehHoje ? 'primary.dark' : '#E2E8F0'
                            }
                          }}
                        >
                          {dia.getDate()}
                        </Button>
                      </Tooltip>

                      <Stack direction="row" spacing={0.25}>
                        <Tooltip title="Dar zoom neste dia">
                          <IconButton
                            size="small"
                            sx={{ p: 0.35, color: '#64748B', '&:hover': { bgcolor: '#E2E8F0', color: '#0F172A' } }}
                            onClick={() => abrirZoomDia(dia)}
                          >
                            <ZoomInIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Bloquear este dia / horário">
                          <IconButton
                            size="small"
                            sx={{ p: 0.35, color: '#94A3B8', '&:hover': { bgcolor: '#FEE2E2', color: '#DC2626' } }}
                            onClick={() => onAbrirNovoBloqueio(key)}
                          >
                            <BlockIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Novo agendamento neste dia">
                          <IconButton
                            size="small"
                            sx={{ p: 0.35, color: '#0F766E', '&:hover': { bgcolor: '#CCFBF1' } }}
                            onClick={() => onAbrirNovoAgendamento(`${key}T09:00`)}
                          >
                            <AddIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Stack>

                    {/* Bloqueios do dia */}
                    {bloqsDia.map((b) => {
                      const horaIni = formatarHora(b.dataHoraInicio);
                      const horaFim = formatarHora(b.dataHoraFim);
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
                      const hora = formatarHora(ag.dataHoraInicio);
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

          {/* PAINEL DO DIA SELECIONADO (Substitui botões minúsculos no Mobile com botões grandes e fáceis de tocar) */}
          {isMobile && (
            <Card sx={{ borderTop: '4px solid #0F766E' }}>
              <CardContent sx={{ p: 2 }}>
                <Stack spacing={1.5}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                    <Box>
                      <Typography variant="subtitle1" fontWeight={800} sx={{ textTransform: 'capitalize' }}>
                        {diaSelecionadoDate.toLocaleDateString('pt-BR', {
                          weekday: 'long',
                          day: '2-digit',
                          month: 'long'
                        })}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {agsDiaSelecionado.length} agendamento(s)
                        {bloqsDiaSelecionado.length > 0 ? ` · ${bloqsDiaSelecionado.length} bloqueio(s)` : ''}
                      </Typography>
                    </Box>

                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<ZoomInIcon />}
                      onClick={() => abrirZoomDia(diaSelecionadoKey)}
                      sx={{ flexShrink: 0, fontWeight: 700 }}
                    >
                      Zoom
                    </Button>
                  </Stack>

                  {/* Botões grandes de ação para o dia selecionado */}
                  <Stack direction="row" spacing={1}>
                    <Button
                      fullWidth
                      size="medium"
                      variant="contained"
                      startIcon={<AddIcon />}
                      onClick={() => onAbrirNovoAgendamento(`${diaSelecionadoKey}T09:00`)}
                      sx={{ py: 1 }}
                    >
                      Agendar
                    </Button>
                    <Button
                      fullWidth
                      size="medium"
                      variant="outlined"
                      color="error"
                      startIcon={<BlockIcon />}
                      onClick={() => onAbrirNovoBloqueio(diaSelecionadoKey)}
                      sx={{ py: 1 }}
                    >
                      Bloquear
                    </Button>
                  </Stack>

                  <Divider />

                  {bloqsDiaSelecionado.length === 0 && agsDiaSelecionado.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 1.5 }}>
                      Agenda livre neste dia. Toque em <strong>Agendar</strong> ou <strong>Zoom</strong> para escolher um horário.
                    </Typography>
                  ) : (
                    <Stack spacing={1}>
                      {bloqsDiaSelecionado.map((b) => renderCartaoBloqueioDetalhado(b))}
                      {agsDiaSelecionado.map((ag) => renderCartaoAgendamentoDetalhado(ag))}
                    </Stack>
                  )}
                </Stack>
              </CardContent>
            </Card>
          )}
        </Stack>
      )}

      {/* ===================================================================== */}
      {/* VISÃO SEMANAL — LAYOUT VERTICAL (Padrão no Mobile, opcional Desktop)  */}
      {/* ===================================================================== */}
      {modo === 'semana' && layoutSemanaEfetivo === 'vertical' && (
        <Stack spacing={1.5}>
          {diasSemana.map((d) => {
            const key = toDateKey(d);
            const ehHoje = key === hojeKey;
            const agsDia = obterAgendamentosDoDia(key);
            const bloqsDia = obterBloqueiosDoDia(key);
            const totalItens = agsDia.length + bloqsDia.length;

            return (
              <Card
                key={key}
                sx={{
                  border: ehHoje ? '2px solid #0F766E' : '1px solid #E2E8F0',
                  overflow: 'hidden'
                }}
              >
                {/* Cabeçalho do Dia na Semana Vertical */}
                <Box
                  sx={{
                    px: 1.75,
                    py: 1.25,
                    bgcolor: ehHoje ? '#F0FDFA' : '#F8FAFC',
                    borderBottom: totalItens > 0 ? '1px solid #E2E8F0' : 'none'
                  }}
                >
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ xs: 'stretch', sm: 'center' }}
                    spacing={1}
                  >
                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1}
                      onClick={() => abrirZoomDia(d)}
                      sx={{ cursor: 'pointer' }}
                    >
                      <Box
                        sx={{
                          minWidth: 42,
                          height: 42,
                          borderRadius: 2,
                          bgcolor: ehHoje ? 'primary.main' : '#FFFFFF',
                          color: ehHoje ? '#FFFFFF' : 'text.primary',
                          border: ehHoje ? 'none' : '1px solid #CBD5E1',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          lineHeight: 1.1
                        }}
                      >
                        <Typography variant="caption" sx={{ fontSize: 10, fontWeight: 700, opacity: 0.85 }}>
                          {DIAS_CABECALHO[d.getDay()]}
                        </Typography>
                        <Typography variant="subtitle2" fontWeight={800}>
                          {String(d.getDate()).padStart(2, '0')}
                        </Typography>
                      </Box>

                      <Box>
                        <Stack direction="row" alignItems="center" spacing={0.75}>
                          <Typography variant="subtitle1" fontWeight={800}>
                            {DIAS_SEMANA_COMPLETO[d.getDay()]}
                          </Typography>
                          {ehHoje && <Chip size="small" color="primary" label="Hoje" sx={{ height: 20, fontSize: 10.5 }} />}
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          {d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })} ·{' '}
                          {agsDia.length > 0 ? `${agsDia.length} agendamento(s)` : 'Sem agendamentos'}
                          {bloqsDia.length > 0 ? ` · ${bloqsDia.length} bloqueio(s)` : ''}
                        </Typography>
                      </Box>
                    </Stack>

                    {/* Botões grandes e acessíveis para o dia */}
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<ZoomInIcon />}
                        onClick={() => abrirZoomDia(d)}
                        sx={{ flex: { xs: 1, sm: 'initial' } }}
                      >
                        Zoom
                      </Button>
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => onAbrirNovoAgendamento(`${key}T09:00`)}
                        sx={{ flex: { xs: 1, sm: 'initial' } }}
                      >
                        Agendar
                      </Button>
                      <Tooltip title="Bloquear este dia / horário">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => onAbrirNovoBloqueio(key)}
                          sx={{ border: '1px solid #FECACA', borderRadius: 1.5, width: 34, height: 34 }}
                        >
                          <BlockIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Stack>
                </Box>

                {/* Lista de compromissos do dia */}
                {totalItens > 0 && (
                  <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                    <Stack spacing={1}>
                      {bloqsDia.map((b) => renderCartaoBloqueioDetalhado(b))}
                      {agsDia.map((ag) => renderCartaoAgendamentoDetalhado(ag))}
                    </Stack>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </Stack>
      )}

      {/* ===================================================================== */}
      {/* VISÃO SEMANAL — LAYOUT GRADE (7 colunas por faixa 15/30/60 min)       */}
      {/* ===================================================================== */}
      {modo === 'semana' && layoutSemanaEfetivo === 'grade' && (
        <Card sx={{ overflowX: 'auto' }}>
          <Box
            sx={{
              px: 1.5,
              py: 1,
              bgcolor: '#F8FAFC',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1
            }}
          >
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Clique em um horário livre para agendar ou no cabeçalho do dia para dar Zoom:
            </Typography>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Grade:
              </Typography>
              {PASSOS_GRADE_MIN.map((p) => (
                <Chip
                  key={p}
                  size="small"
                  label={`${p} min`}
                  color={passoSemanaEfetivo === p ? 'primary' : 'default'}
                  variant={passoSemanaEfetivo === p ? 'filled' : 'outlined'}
                  onClick={() => setPassoGradePreferido(p)}
                />
              ))}
            </Stack>
          </Box>
          <Box sx={{ minWidth: 780 }}>
            {/* Cabeçalho da Semana (clique no dia para dar Zoom) */}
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
                  <Tooltip title="Clique para dar zoom neste dia" key={key}>
                    <Box
                      onClick={() => abrirZoomDia(d)}
                      sx={{
                        p: 1,
                        textAlign: 'center',
                        cursor: 'pointer',
                        borderLeft: '1px solid #E2E8F0',
                        bgcolor: ehHoje ? '#F0FDFA' : 'transparent',
                        '&:hover': { bgcolor: '#E2E8F0' }
                      }}
                    >
                      <Typography variant="caption" color="text.secondary" display="block">
                        {DIAS_CABECALHO[d.getDay()]}
                      </Typography>
                      <Stack direction="row" justifyContent="center" alignItems="center" spacing={0.3}>
                        <Typography variant="subtitle2" fontWeight={800} color={ehHoje ? 'primary.main' : 'text.primary'}>
                          {d.getDate()}/{d.getMonth() + 1}
                        </Typography>
                        <ZoomInIcon sx={{ fontSize: 13, color: '#64748B' }} />
                      </Stack>
                    </Box>
                  </Tooltip>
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

            {/* Grade Horária Fracionada (15 / 30 / 60 min) */}
            {slotsSemanaGrade.map((slotMin) => {
              const slotFim = slotMin + passoSemanaEfetivo;
              const slotStr = formatarMinutosDoDia(slotMin);
              const ehHoraCheia = slotMin % 60 === 0;

              return (
                <Box
                  key={slotMin}
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: '64px repeat(7, minmax(0, 1fr))',
                    borderBottom: ehHoraCheia ? '1px solid #E2E8F0' : '1px dashed #F1F5F9',
                    minHeight: passoSemanaEfetivo === 60 ? 54 : passoSemanaEfetivo === 30 ? 40 : 32
                  }}
                >
                  <Box
                    sx={{
                      p: 0.6,
                      fontSize: ehHoraCheia ? 11.5 : 10,
                      fontWeight: ehHoraCheia ? 700 : 500,
                      color: ehHoraCheia ? '#475569' : '#94A3B8',
                      textAlign: 'right',
                      pr: 1.25
                    }}
                  >
                    {slotStr}
                  </Box>
                  {diasSemana.map((d) => {
                    const key = toDateKey(d);
                    const agsDia = obterAgendamentosDoDia(key);
                    const agsSlot = agsDia.filter((a) => {
                      const iniM = minutosDoDia(new Date(a.dataHoraInicio));
                      return iniM >= slotMin && iniM < slotFim;
                    });
                    const agsEmAndamento = agsDia.filter((a) => {
                      if (a.status.startsWith('cancelado')) return false;
                      const iniM = minutosDoDia(new Date(a.dataHoraInicio));
                      const fimM = minutosDoDia(new Date(a.dataHoraFim));
                      return iniM < slotMin && fimM > slotMin;
                    });
                    const bloqsSlot = obterBloqueiosDoDia(key).filter((b) => {
                      if (b.diaInteiro) return false;
                      const iniM = minutosDoDia(new Date(b.dataHoraInicio));
                      const fimM = minutosDoDia(new Date(b.dataHoraFim));
                      return iniM < slotFim && fimM > slotMin;
                    });

                    return (
                      <Box
                        key={key}
                        onClick={(e) => {
                          if (e.target === e.currentTarget) {
                            onAbrirNovoAgendamento(`${key}T${slotStr}`);
                          }
                        }}
                        sx={{
                          p: 0.35,
                          borderLeft: '1px solid #E2E8F0',
                          cursor: 'pointer',
                          '&:hover': { bgcolor: '#F8FAFC' },
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 0.35
                        }}
                      >
                        {bloqsSlot.map((b) => (
                          <Box
                            key={b.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setBloqSelecionado(b);
                            }}
                            sx={{
                              px: 0.7,
                              py: 0.3,
                              borderRadius: 1,
                              color: '#fff',
                              fontSize: 10.5,
                              fontWeight: 700,
                              background: `repeating-linear-gradient(45deg, ${b.corHex}, ${b.corHex} 6px, ${b.corHex}CC 6px, ${b.corHex}CC 12px)`
                            }}
                          >
                            🚫 {b.titulo}
                          </Box>
                        ))}

                        {agsEmAndamento.map((ag) => {
                          const cor = getCorAgendamento(ag);
                          return (
                            <Box
                              key={`cont-${ag.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setAgSelecionado(ag);
                              }}
                              sx={{
                                px: 0.65,
                                py: 0.25,
                                borderRadius: 1,
                                bgcolor: `${cor}18`,
                                borderLeft: `3px solid ${cor}`,
                                color: '#334155',
                                fontSize: 10.5,
                                fontWeight: 600,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              ↳ {ag.cliente?.nome || 'Cliente'} (até {formatarHora(ag.dataHoraFim)})
                            </Box>
                          );
                        })}

                        {agsSlot.map((ag) => {
                          const cor = getCorAgendamento(ag);
                          const cancelado = ag.status.startsWith('cancelado');
                          const hIni = formatarHora(ag.dataHoraInicio);
                          const hFim = formatarHora(ag.dataHoraFim);
                          return (
                            <Box
                              key={ag.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setAgSelecionado(ag);
                              }}
                              sx={{
                                px: 0.7,
                                py: 0.4,
                                borderRadius: 1.2,
                                bgcolor: cor,
                                color: '#fff',
                                fontSize: 11,
                                fontWeight: 600,
                                opacity: cancelado ? 0.45 : 1,
                                textDecoration: cancelado ? 'line-through' : 'none'
                              }}
                            >
                              {hIni}–{hFim} · {ag.formatoAtendimento === 'online' ? '💻 ' : ''}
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
              );
            })}
          </Box>
        </Card>
      )}

      {/* ===================================================================== */}
      {/* VISÃO DIA — ZOOM NO DIA (Linha do tempo detalhada + seletor semanal)  */}
      {/* ===================================================================== */}
      {modo === 'dia' && (
        <Stack spacing={1.5}>
          {/* Faixa rápida com os 7 dias da semana para alternar o dia com 1 toque */}
          <Card>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                p: 0.75,
                gap: 0.5,
                bgcolor: '#F8FAFC'
              }}
            >
              {diasSemana.map((d) => {
                const key = toDateKey(d);
                const ativo = key === diaZoomKey;
                const ehHoje = key === hojeKey;
                const qtdAgs = obterAgendamentosDoDia(key).length;
                const temBloq = obterBloqueiosDoDia(key).length > 0;

                return (
                  <Box
                    key={key}
                    onClick={() => {
                      setDataRef(d);
                      setDiaSelecionadoKey(key);
                    }}
                    sx={{
                      cursor: 'pointer',
                      py: 0.75,
                      px: 0.25,
                      borderRadius: 2,
                      textAlign: 'center',
                      bgcolor: ativo ? 'primary.main' : ehHoje ? '#CCFBF1' : '#FFFFFF',
                      color: ativo ? '#FFFFFF' : 'text.primary',
                      border: ativo ? '1px solid #0F766E' : '1px solid #E2E8F0',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 0.25,
                      userSelect: 'none',
                      WebkitTapHighlightColor: 'transparent'
                    }}
                  >
                    <Typography sx={{ fontSize: 10.5, fontWeight: 700, opacity: ativo ? 0.9 : 0.7 }}>
                      {DIAS_CABECALHO[d.getDay()]}
                    </Typography>
                    <Typography sx={{ fontSize: 14, fontWeight: 800, lineHeight: 1.1 }}>
                      {d.getDate()}
                    </Typography>
                    <Stack direction="row" spacing={0.35} sx={{ minHeight: 7, alignItems: 'center' }}>
                      {qtdAgs > 0 && (
                        <Box
                          sx={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            bgcolor: ativo ? '#FFFFFF' : '#0F766E'
                          }}
                        />
                      )}
                      {temBloq && (
                        <Box
                          sx={{
                            width: 6,
                            height: 6,
                            borderRadius: '2px',
                            bgcolor: ativo ? '#FCA5A5' : '#DC2626'
                          }}
                        />
                      )}
                    </Stack>
                  </Box>
                );
              })}
            </Box>
          </Card>

          {/* Bloqueios de Dia Inteiro */}
          {bloqsDiaZoom.some((b) => b.diaInteiro) && (
            <Stack spacing={0.75}>
              {bloqsDiaZoom
                .filter((b) => b.diaInteiro)
                .map((b) => renderCartaoBloqueioDetalhado(b))}
            </Stack>
          )}

          {/* Grade Horária com Zoom e Intervalo Fracionado (15 / 30 / 60 min) */}
          <Card sx={{ overflow: 'hidden' }}>
            <Box
              sx={{
                px: 2,
                py: 1.25,
                bgcolor: '#F8FAFC',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1
              }}
            >
              <Typography variant="subtitle2" fontWeight={700} color="text.secondary">
                {agsDiaZoom.length} agendamento(s) · Toque em qualquer horário para agendar
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    Intervalo:
                  </Typography>
                  {PASSOS_GRADE_MIN.map((p) => (
                    <Chip
                      key={p}
                      size="small"
                      variant={passoDiaEfetivo === p ? 'filled' : 'outlined'}
                      color={passoDiaEfetivo === p ? 'secondary' : 'default'}
                      label={`${p}m`}
                      onClick={() => setPassoGradePreferido(p)}
                    />
                  ))}
                </Stack>
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    Zoom:
                  </Typography>
                  <Chip
                    size="small"
                    variant={zoomDiaNivel === 0 ? 'filled' : 'outlined'}
                    color={zoomDiaNivel === 0 ? 'primary' : 'default'}
                    label="100%"
                    onClick={() => setZoomDiaNivel(0)}
                  />
                  <Chip
                    size="small"
                    variant={zoomDiaNivel === 1 ? 'filled' : 'outlined'}
                    color={zoomDiaNivel === 1 ? 'primary' : 'default'}
                    label="150%"
                    onClick={() => setZoomDiaNivel(1)}
                  />
                  <Chip
                    size="small"
                    variant={zoomDiaNivel === 2 ? 'filled' : 'outlined'}
                    color={zoomDiaNivel === 2 ? 'primary' : 'default'}
                    label="200%"
                    onClick={() => setZoomDiaNivel(2)}
                  />
                </Stack>
              </Stack>
            </Box>

            {slotsDiaZoom.map((slotMin) => {
              const slotFim = slotMin + passoDiaEfetivo;
              const slotStr = formatarMinutosDoDia(slotMin);
              const ehHoraCheia = slotMin % 60 === 0;
              const ehSlotAtual =
                diaZoomKey === hojeKey && minutosAtuaisHoje >= slotMin && minutosAtuaisHoje < slotFim;

              const agsSlot = agsDiaZoom.filter((a) => {
                const iniM = minutosDoDia(new Date(a.dataHoraInicio));
                return iniM >= slotMin && iniM < slotFim;
              });

              const agsEmAndamento = agsDiaZoom.filter((a) => {
                if (a.status.startsWith('cancelado')) return false;
                const iniM = minutosDoDia(new Date(a.dataHoraInicio));
                const fimM = minutosDoDia(new Date(a.dataHoraFim));
                return iniM < slotMin && fimM > slotMin;
              });

              const bloqsSlot = bloqsDiaZoom.filter((b) => {
                if (b.diaInteiro) return false;
                const iniM = minutosDoDia(new Date(b.dataHoraInicio));
                const fimM = minutosDoDia(new Date(b.dataHoraFim));
                return iniM < slotFim && fimM > slotMin;
              });

              // Sugestão inteligente do próximo horário livre exato após o último atendimento desta faixa
              const ultimoFimMinNoSlot = [...agsSlot, ...agsEmAndamento]
                .filter((a) => !a.status.startsWith('cancelado'))
                .map((a) => minutosDoDia(new Date(a.dataHoraFim)))
                .filter((fimM) => fimM > slotMin && fimM < slotFim)
                .sort((a, b) => b - a)[0];

              const proximoHorarioEncaixe = ultimoFimMinNoSlot
                ? formatarMinutosDoDia(ultimoFimMinNoSlot)
                : slotStr;

              const slotLivre = agsSlot.length === 0 && agsEmAndamento.length === 0 && bloqsSlot.length === 0;

              return (
                <Box
                  key={slotMin}
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '64px 1fr', sm: '80px 1fr' },
                    minHeight:
                      passoDiaEfetivo === 60
                        ? zoomConfig.alturaPx + 14
                        : passoDiaEfetivo === 30
                        ? zoomConfig.alturaPx
                        : Math.max(46, zoomConfig.alturaPx - 12),
                    borderBottom: ehHoraCheia ? '1px solid #CBD5E1' : '1px dashed #E2E8F0',
                    bgcolor: ehSlotAtual ? '#F0FDFA' : '#FFFFFF',
                    position: 'relative'
                  }}
                >
                  {/* Coluna do Horário */}
                  <Box
                    sx={{
                      p: 1,
                      borderRight: '1px solid #E2E8F0',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                      bgcolor: ehSlotAtual ? '#CCFBF1' : ehHoraCheia ? '#F8FAFC' : '#FFFFFF'
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: ehSlotAtual ? 900 : ehHoraCheia ? 700 : 500,
                        color: ehSlotAtual ? '#0F766E' : ehHoraCheia ? '#334155' : '#94A3B8',
                        fontSize: ehHoraCheia ? (zoomDiaNivel >= 2 ? 13 : 12) : 11
                      }}
                    >
                      {slotStr}
                    </Typography>
                    {ehSlotAtual && (
                      <Chip
                        size="small"
                        color="primary"
                        label="Agora"
                        sx={{ height: 18, fontSize: 9.5, '& .MuiChip-label': { px: 0.6 } }}
                      />
                    )}
                  </Box>

                  {/* Área dos compromissos + ação rápida na faixa */}
                  <Box
                    onClick={(e) => {
                      if (e.target === e.currentTarget) {
                        onAbrirNovoAgendamento(`${diaZoomKey}T${proximoHorarioEncaixe}`);
                      }
                    }}
                    sx={{
                      p: zoomDiaNivel === 0 ? 0.75 : 1.05,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: slotLivre ? 'center' : 'flex-start',
                      gap: 0.75,
                      '&:hover': { bgcolor: 'rgba(15, 118, 110, 0.03)' }
                    }}
                  >
                    {bloqsSlot.map((b) => renderCartaoBloqueioDetalhado(b))}

                    {agsEmAndamento.map((ag) => {
                      const cor = getCorAgendamento(ag);
                      return (
                        <Box
                          key={`andamento-${ag.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setAgSelecionado(ag);
                          }}
                          sx={{
                            px: 1.15,
                            py: 0.65,
                            borderRadius: 1.25,
                            bgcolor: `${cor}14`,
                            borderLeft: `4px solid ${cor}`,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 1
                          }}
                        >
                          <Typography variant="caption" fontWeight={700} color="text.primary">
                            ↳ Em andamento: {ag.cliente?.nome || 'Cliente'} ({formatarHora(ag.dataHoraInicio)}–
                            {formatarHora(ag.dataHoraFim)})
                          </Typography>
                          <Chip
                            size="small"
                            label={`até ${formatarHora(ag.dataHoraFim)}`}
                            sx={{ height: 20, fontSize: 10, bgcolor: '#FFFFFF' }}
                          />
                        </Box>
                      );
                    })}

                    {agsSlot.map((ag) => renderCartaoAgendamentoDetalhado(ag, zoomDiaNivel === 0))}

                    {slotLivre ? (
                      <Stack
                        direction="row"
                        alignItems="center"
                        justifyContent="space-between"
                        onClick={() => onAbrirNovoAgendamento(`${diaZoomKey}T${slotStr}`)}
                        sx={{ color: '#94A3B8', px: 0.5 }}
                      >
                        <Typography variant="caption" sx={{ color: '#94A3B8' }}>
                          Horário livre — toque para agendar às {slotStr}
                        </Typography>
                        <AddIcon sx={{ fontSize: 18, color: '#0F766E', opacity: 0.65 }} />
                      </Stack>
                    ) : (
                      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <Button
                          size="small"
                          variant="text"
                          startIcon={<AddIcon />}
                          onClick={(e) => {
                            e.stopPropagation();
                            onAbrirNovoAgendamento(`${diaZoomKey}T${proximoHorarioEncaixe}`);
                          }}
                          sx={{ py: 0.1, fontSize: 11.5 }}
                        >
                          {ultimoFimMinNoSlot
                            ? `Agendar a seguir (${proximoHorarioEncaixe})`
                            : `Encaixar às ${slotStr}`}
                        </Button>
                      </Box>
                    )}
                  </Box>
                </Box>
              );
            })}
          </Card>
        </Stack>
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
                  {new Date(agSelecionado.dataHoraInicio).toLocaleDateString('pt-BR', {
                    weekday: 'short',
                    day: '2-digit',
                    month: '2-digit'
                  })}{' '}
                  · {formatarHora(agSelecionado.dataHoraInicio)} às {formatarHora(agSelecionado.dataHoraFim)}
                  {formatarDuracaoAgendamento(agSelecionado.dataHoraInicio, agSelecionado.dataHoraFim)
                    ? ` (${formatarDuracaoAgendamento(agSelecionado.dataHoraInicio, agSelecionado.dataHoraFim)})`
                    : ''}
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

                {!agSelecionado.status.startsWith('cancelado') && (
                  <Box sx={{ pt: 0.5 }}>
                    <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                      Adicionar na sua agenda externa (1 clique):
                    </Typography>
                    <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                      <Button
                        size="small"
                        variant="outlined"
                        href={gerarLinkGoogleCalendarEvento({
                          titulo: `${agSelecionado.cliente?.nome || 'Cliente'} — ${agSelecionado.servico?.nome || 'Atendimento'}`,
                          dataHoraInicio: agSelecionado.dataHoraInicio,
                          dataHoraFim: agSelecionado.dataHoraFim,
                          local:
                            agSelecionado.formatoAtendimento === 'online'
                              ? agSelecionado.linkReuniao || 'Atendimento Online'
                              : undefined,
                          descricao: [
                            `Cliente: ${agSelecionado.cliente?.nome || 'Cliente'}`,
                            agSelecionado.cliente?.whatsapp ? `WhatsApp: ${agSelecionado.cliente.whatsapp}` : '',
                            agSelecionado.servico?.nome ? `Serviço: ${agSelecionado.servico.nome}` : '',
                            agSelecionado.linkReuniao ? `Link online: ${agSelecionado.linkReuniao}` : '',
                            agSelecionado.observacoes ? `Obs.: ${agSelecionado.observacoes}` : ''
                          ]
                            .filter(Boolean)
                            .join('\n')
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        📅 Google
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        href={gerarLinkOutlookTeamsEvento(
                          {
                            titulo: `${agSelecionado.cliente?.nome || 'Cliente'} — ${agSelecionado.servico?.nome || 'Atendimento'}`,
                            dataHoraInicio: agSelecionado.dataHoraInicio,
                            dataHoraFim: agSelecionado.dataHoraFim,
                            local:
                              agSelecionado.formatoAtendimento === 'online'
                                ? agSelecionado.linkReuniao || 'Atendimento Online'
                                : undefined,
                            descricao: [
                              `Cliente: ${agSelecionado.cliente?.nome || 'Cliente'}`,
                              agSelecionado.servico?.nome ? `Serviço: ${agSelecionado.servico.nome}` : '',
                              agSelecionado.linkReuniao ? `Link online: ${agSelecionado.linkReuniao}` : ''
                            ]
                              .filter(Boolean)
                              .join('\n')
                          },
                          true
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        💼 Teams / Outlook
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() =>
                          baixarArquivoIcsEvento(
                            {
                              titulo: `${agSelecionado.cliente?.nome || 'Cliente'} — ${agSelecionado.servico?.nome || 'Atendimento'}`,
                              dataHoraInicio: agSelecionado.dataHoraInicio,
                              dataHoraFim: agSelecionado.dataHoraFim,
                              local:
                                agSelecionado.formatoAtendimento === 'online'
                                  ? agSelecionado.linkReuniao || 'Atendimento Online'
                                  : undefined,
                              descricao: [
                                `Cliente: ${agSelecionado.cliente?.nome || 'Cliente'}`,
                                agSelecionado.servico?.nome ? `Serviço: ${agSelecionado.servico.nome}` : '',
                                agSelecionado.linkReuniao ? `Link online: ${agSelecionado.linkReuniao}` : ''
                              ]
                                .filter(Boolean)
                                .join('\n')
                            },
                            `agendamento-${agSelecionado.id.slice(0, 8)}.ics`
                          )
                        }
                      >
                        📥 .ics
                      </Button>
                    </Stack>
                  </Box>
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
                              width: 28,
                              height: 28,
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
              {onEditarAgendamento && !agSelecionado.status.startsWith('cancelado') && (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<EditCalendarIcon />}
                  onClick={() => {
                    onEditarAgendamento(agSelecionado);
                    setAgSelecionado(null);
                  }}
                >
                  Reagendar / Editar
                </Button>
              )}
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
