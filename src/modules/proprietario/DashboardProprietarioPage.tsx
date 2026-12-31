import React, { useEffect, useState, useCallback } from 'react';
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Stack,
  Tabs,
  Tab,
  Chip,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  LinearProgress,
  Box,
  IconButton,
  Tooltip,
  ToggleButtonGroup,
  ToggleButton,
  FormControlLabel,
  Switch
} from '@mui/material';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import AddIcon from '@mui/icons-material/Add';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import BlockIcon from '@mui/icons-material/Block';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ViewListIcon from '@mui/icons-material/ViewList';
import ReplayIcon from '@mui/icons-material/Replay';
import { AutenticacaoService } from '../../services/AutenticacaoService';
import { useAssinatura } from '../../hooks/useAssinatura';
import { useNavigate } from 'react-router-dom';
import {
  AgendaService,
  AgendamentoItem,
  BloqueioAgendaItem,
  CapacidadeProfissionais,
  ClienteItem,
  DashboardResumo,
  ListaEsperaItem,
  PacoteItem,
  ProfissionalItem,
  ProprietarioConfig,
  ServicoItem,
  StatusWhatsappInfo
} from '../../services/AgendaService';
import { OfflineSyncService } from '../../services/offlineSyncService';
import {
  COMUNICADORES_ONLINE,
  detectarComunicadorPorUrl,
  labelComunicadorOnline,
  montarLinkWhatsappManual
} from '../../services/whatsappService';
import {
  AgendaCalendarioView,
  CORES_AGENDAMENTO,
  CORES_BLOQUEIO
} from './AgendaCalendarioView';
import { RelatorioMensalView } from './RelatorioMensalView';
import { ListaEsperaView } from './ListaEsperaView';
import { IntegracaoCalendarioCard } from './IntegracaoCalendarioCard';
import { PrivacidadeLgpdCard } from './PrivacidadeLgpdCard';
import { HorariosFuncionamentoCard } from './HorariosFuncionamentoCard';

const DIAS_SEMANA_OPTS = [
  { valor: 0, label: 'Dom' },
  { valor: 1, label: 'Seg' },
  { valor: 2, label: 'Ter' },
  { valor: 3, label: 'Qua' },
  { valor: 4, label: 'Qui' },
  { valor: 5, label: 'Sex' },
  { valor: 6, label: 'Sáb' }
];

const DURACOES_RAPIDAS_MIN = [15, 20, 30, 40, 45, 50, 60, 90, 120];
const DURACOES_MINIMAS_CONFIG = [15, 20, 30, 45, 60];

function formatarIsoLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

function somarMinutosIsoLocal(isoLocal: string, minutos: number): string {
  if (!isoLocal) return '';
  const dt = new Date(isoLocal);
  if (isNaN(dt.getTime())) return '';
  return formatarIsoLocal(new Date(dt.getTime() + Math.max(5, minutos) * 60 * 1000));
}

function calcularDuracaoMinutos(inicioLocal: string, fimLocal: string): number | null {
  if (!inicioLocal || !fimLocal) return null;
  const ini = new Date(inicioLocal);
  const fim = new Date(fimLocal);
  if (isNaN(ini.getTime()) || isNaN(fim.getTime())) return null;
  return Math.round((fim.getTime() - ini.getTime()) / 60000);
}

function formatarDuracaoMinutos(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

export const DashboardProprietarioPage: React.FC = () => {
  const navigate = useNavigate();
  const usuario = AutenticacaoService.getUsuario();
  const userId = usuario?.id || '';
  const { status: statusAssinatura } = useAssinatura();

  const [aba, setAba] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [origemDados, setOrigemDados] = useState<'online' | 'offline'>('online');
  const [aviso, setAviso] = useState<{ tipo: 'success' | 'error' | 'info'; texto: string } | null>(null);

  const [config, setConfig] = useState<ProprietarioConfig | null>(null);
  const [statusWhatsapp, setStatusWhatsapp] = useState<StatusWhatsappInfo | null>(null);
  const [profissionais, setProfissionais] = useState<ProfissionalItem[]>([]);
  const [capacidadeProf, setCapacidadeProf] = useState<CapacidadeProfissionais | null>(null);
  const [filtroProfissionalId, setFiltroProfissionalId] = useState<string>('');
  const [servicos, setServicos] = useState<ServicoItem[]>([]);
  const [clientes, setClientes] = useState<ClienteItem[]>([]);
  const [pacotes, setPacotes] = useState<PacoteItem[]>([]);
  const [agendamentos, setAgendamentos] = useState<AgendamentoItem[]>([]);
  const [bloqueios, setBloqueios] = useState<BloqueioAgendaItem[]>([]);
  const [listaEspera, setListaEspera] = useState<ListaEsperaItem[]>([]);
  const [encaixeListaEsperaId, setEncaixeListaEsperaId] = useState<string>('');
  const [resumo, setResumo] = useState<DashboardResumo | null>(null);
  const [modoAgenda, setModoAgenda] = useState<'calendario' | 'lista'>('calendario');

  // Dialog Novo Agendamento
  const [modalAgendamento, setModalAgendamento] = useState(false);
  const [agIdCliente, setAgIdCliente] = useState('');
  const [agNomeNovo, setAgNomeNovo] = useState('');
  const [agResponsavelNovo, setAgResponsavelNovo] = useState('');
  const [agWhatsappNovo, setAgWhatsappNovo] = useState('');
  const [agIdServico, setAgIdServico] = useState('');
  const [agIdProfissional, setAgIdProfissional] = useState('');
  const [agModalidade, setAgModalidade] = useState<'individual' | 'pacote' | 'retorno'>('individual');
  const [agFormato, setAgFormato] = useState<'presencial' | 'online'>('presencial');
  const [agTipoComunicador, setAgTipoComunicador] = useState<string>('google_meet');
  const [agLinkReuniao, setAgLinkReuniao] = useState('');
  const [agIdPacote, setAgIdPacote] = useState('');
  const [agIdOrigem, setAgIdOrigem] = useState('');
  const [agDataHora, setAgDataHora] = useState('');
  const [agDataHoraFim, setAgDataHoraFim] = useState('');
  const [agValor, setAgValor] = useState('');
  const [agCorHex, setAgCorHex] = useState('#0F766E');
  const [agObs, setAgObs] = useState('');
  const [agRepetirAtivo, setAgRepetirAtivo] = useState(false);
  const [agRepetirTipo, setAgRepetirTipo] = useState<'semanal' | 'quinzenal' | 'dias_semana' | 'mensal'>('semanal');
  const [agRepetirDias, setAgRepetirDias] = useState<number[]>([2, 4]);
  const [agRepetirQtd, setAgRepetirQtd] = useState('4');

  // Dialog Novo Bloqueio
  const [modalBloqueio, setModalBloqueio] = useState(false);
  const [bloqIdProfissional, setBloqIdProfissional] = useState<string>('');
  const [bloqTitulo, setBloqTitulo] = useState('Horário Indisponível');
  const [bloqDiaInteiro, setBloqDiaInteiro] = useState(false);
  const [bloqData, setBloqData] = useState(new Date().toISOString().slice(0, 10));
  const [bloqHoraInicio, setBloqHoraInicio] = useState('12:00');
  const [bloqHoraFim, setBloqHoraFim] = useState('14:00');
  const [bloqCorHex, setBloqCorHex] = useState('#DC2626');
  const [bloqObs, setBloqObs] = useState('');

  // Dialog Novo Pacote
  const [modalPacote, setModalPacote] = useState(false);
  const [pacIdCliente, setPacIdCliente] = useState('');
  const [pacIdServico, setPacIdServico] = useState('');
  const [pacTitulo, setPacTitulo] = useState('');
  const [pacTotalSessoes, setPacTotalSessoes] = useState('8');
  const [pacValorTotal, setPacValorTotal] = useState('600');
  const [pacValidade, setPacValidade] = useState('');

  // Dialog Novo Cliente
  const [modalCliente, setModalCliente] = useState(false);
  const [cliNome, setCliNome] = useState('');
  const [cliResponsavel, setCliResponsavel] = useState('');
  const [cliWhatsapp, setCliWhatsapp] = useState('');
  const [cliEmail, setCliEmail] = useState('');

  // Dialog Novo / Editar Serviço
  const [modalServico, setModalServico] = useState(false);
  const [srvEditandoId, setSrvEditandoId] = useState<string | null>(null);
  const [srvNome, setSrvNome] = useState('');
  const [srvDuracao, setSrvDuracao] = useState('60');
  const [srvValor, setSrvValor] = useState('100');
  const [srvFormatoPadrao, setSrvFormatoPadrao] = useState<'presencial' | 'online' | 'ambos'>('presencial');

  // Dialog Novo Profissional (Multi-Agendas PJ)
  const [modalProfissional, setModalProfissional] = useState(false);

  // Dialog Reagendar / Editar Agendamento
  const [agEditando, setAgEditando] = useState<AgendamentoItem | null>(null);
  const [editInicio, setEditInicio] = useState('');
  const [editFim, setEditFim] = useState('');
  const [editFormato, setEditFormato] = useState<'presencial' | 'online'>('presencial');
  const [editComunicador, setEditComunicador] = useState('google_meet');
  const [editLink, setEditLink] = useState('');
  const [editValor, setEditValor] = useState('');
  const [editObs, setEditObs] = useState('');
  const [editSalvando, setEditSalvando] = useState(false);
  const [profNome, setProfNome] = useState('');
  const [profEspecialidade, setProfEspecialidade] = useState('');
  const [profWhatsapp, setProfWhatsapp] = useState('');
  const [profCorHex, setProfCorHex] = useState('#0284C7');

  const carregarDados = useCallback(async () => {
    if (!userId) return;
    setCarregando(true);
    try {
      const dados = await AgendaService.carregarTudo(userId);
      setConfig(dados.config);
      setProfissionais(dados.profissionais || []);
      setCapacidadeProf(dados.capacidadeProfissionais || null);
      setServicos(dados.servicos);
      setClientes(dados.clientes);
      setPacotes(dados.pacotes);
      setAgendamentos(dados.agendamentos);
      setBloqueios(dados.bloqueios || []);
      setListaEspera(dados.listaEspera || []);
      setResumo(dados.resumo);
      setOrigemDados(dados.origem);
      if (dados.origem === 'online') {
        AgendaService.obterStatusWhatsapp().then((st) => setStatusWhatsapp(st));
      }
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao carregar agenda.' });
    } finally {
      setCarregando(false);
    }
  }, [userId]);

  useEffect(() => {
    carregarDados();
    if (userId && navigator.onLine) {
      OfflineSyncService.sincronizarBidirecional(userId).catch(() => undefined);
    }
    const onOnline = () => {
      if (userId) {
        OfflineSyncService.sincronizarBidirecional(userId)
          .then(() => carregarDados())
          .catch(() => undefined);
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [userId, carregarDados]);

  const linkPublicoAgenda = config?.slugPublico
    ? `${window.location.origin}/agendar/${config.slugPublico}`
    : '';

  const copiarLinkPublico = () => {
    if (!linkPublicoAgenda) return;
    navigator.clipboard.writeText(linkPublicoAgenda);
    setAviso({ tipo: 'success', texto: 'Link público da sua agenda copiado!' });
  };

  const handleEnviarWhatsappManual = async (
    ag: AgendamentoItem,
    tipo: 'lembrete' | 'confirmacao' | 'cancelamento' = 'lembrete'
  ) => {
    const modoPreferido = config?.whatsappModoEnvio || 'manual';
    const podeUsarOficial =
      navigator.onLine &&
      modoPreferido === 'oficial_meta' &&
      Boolean(statusWhatsapp?.oficialConfiguradoNoServidor) &&
      (statusWhatsapp?.restantesOficial ?? 0) > 0;

    if (podeUsarOficial) {
      try {
        const res = await AgendaService.registrarWhatsappEnviado(ag.id, tipo, 'oficial_meta');
        if (res.modoExecutado === 'oficial_meta') {
          setAviso({
            tipo: 'success',
            texto: `✅ Mensagem enviada automaticamente pela API Oficial do WhatsApp (Meta)!`
          });
          await carregarDados();
          return;
        }
      } catch {
        // fallback seguro para manual (R$ 0)
      }
    }

    // Modo Manual Grátis (R$ 0 — funciona inclusive offline!)
    const localLink = montarLinkWhatsappManual({
      nomeCliente: ag.cliente?.nome || 'Cliente',
      responsavelCliente: ag.cliente?.responsavel || null,
      telefoneCliente: ag.cliente?.whatsapp || '',
      nomeNegocio: config?.nomeNegocio || usuario?.nomeNegocio || 'Minha Agenda',
      slugPublico: config?.slugPublico || usuario?.slugPublico || null,
      nomeProfissional: ag.profissional?.nome || null,
      nomeServico: ag.servico?.nome || 'Atendimento',
      dataHoraInicio: ag.dataHoraInicio,
      tokenPublico: ag.tokenPublico,
      tipoAtendimento: ag.tipoAtendimento,
      formatoAtendimento: ag.formatoAtendimento || 'presencial',
      tipoComunicador: ag.tipoComunicador || config?.tipoComunicadorPadrao || null,
      linkReuniao: ag.linkReuniao || config?.linkReuniaoPadrao || null,
      pacoteInfo: ag.pacote
        ? {
            titulo: ag.pacote.titulo,
            sessoesUtilizadas: ag.pacote.sessoesUtilizadas,
            totalSessoes: ag.pacote.totalSessoes
          }
        : null,
      endereco: config?.endereco,
      tipoMensagem: tipo
    });

    window.open(localLink.url, '_blank', 'noopener,noreferrer');

    if (navigator.onLine) {
      try {
        await AgendaService.registrarWhatsappEnviado(ag.id, tipo, 'manual');
        carregarDados();
      } catch {
        // não bloqueia envio manual
      }
    }
  };

  const obterDuracaoPadraoMin = (idServicoAlvo?: string): number => {
    const srv = servicos.find((s) => s.id === (idServicoAlvo ?? agIdServico));
    return srv?.duracaoMin || config?.duracaoPadraoMin || 30;
  };

  const definirHorarioAgendamento = (inicioLocal: string, duracaoMinOpcional?: number) => {
    setAgDataHora(inicioLocal);
    const duracao = duracaoMinOpcional ?? obterDuracaoPadraoMin();
    setAgDataHoraFim(somarMinutosIsoLocal(inicioLocal, duracao));
  };

  const obterValorPadraoAtendimento = (idServicoAlvo?: string): number => {
    const srv = servicos.find((s) => s.id === (idServicoAlvo ?? agIdServico));
    if (srv) return Number(srv.valorIndividual || 0);
    return Number(config?.valorAtendimentoPadrao ?? 100);
  };

  const abrirModalNovoAgendamento = (inicioLocalOpcional?: string) => {
    const servicosAtivosLista = servicos.filter((s) => s.ativo);
    let srvIdParaUsar = agIdServico;
    if (!srvIdParaUsar && servicosAtivosLista.length > 0) {
      srvIdParaUsar = servicosAtivosLista[0].id;
      setAgIdServico(srvIdParaUsar);
    }
    if (!agValor && agModalidade === 'individual') {
      setAgValor(String(obterValorPadraoAtendimento(srvIdParaUsar)));
    }
    if (inicioLocalOpcional) {
      definirHorarioAgendamento(inicioLocalOpcional, obterDuracaoPadraoMin(srvIdParaUsar));
    } else if (!agDataHora) {
      const agora = new Date();
      const passo = Math.min(30, Math.max(15, config?.duracaoPadraoMin || 30));
      const proxMin = Math.ceil((agora.getMinutes() + 1) / passo) * passo;
      agora.setMinutes(proxMin, 0, 0);
      definirHorarioAgendamento(formatarIsoLocal(agora), obterDuracaoPadraoMin(srvIdParaUsar));
    }
    if (filtroProfissionalId) setAgIdProfissional(filtroProfissionalId);
    setModalAgendamento(true);
  };

  const agDuracaoCalculadaMin = calcularDuracaoMinutos(agDataHora, agDataHoraFim);

  const handleCriarAgendamento = async () => {
    try {
      const inicioDt = new Date(agDataHora);
      const fimDt = agDataHoraFim ? new Date(agDataHoraFim) : null;
      if (isNaN(inicioDt.getTime())) {
        setAviso({ tipo: 'error', texto: 'Informe uma data e hora inicial válida.' });
        return;
      }
      if (fimDt && (isNaN(fimDt.getTime()) || fimDt.getTime() <= inicioDt.getTime())) {
        setAviso({ tipo: 'error', texto: 'A data e hora final deve ser maior que a data e hora inicial.' });
        return;
      }
      const duracaoCalculada = fimDt
        ? Math.max(5, Math.round((fimDt.getTime() - inicioDt.getTime()) / 60000))
        : obterDuracaoPadraoMin();

      const res = await AgendaService.criarAgendamento(userId, {
        idCliente: agIdCliente || undefined,
        nomeCliente: !agIdCliente ? agNomeNovo : undefined,
        responsavelCliente: !agIdCliente && agResponsavelNovo ? agResponsavelNovo : undefined,
        whatsappCliente: !agIdCliente ? agWhatsappNovo : undefined,
        idServico: agIdServico || undefined,
        idProfissional: agIdProfissional || filtroProfissionalId || undefined,
        tipoAtendimento: agModalidade,
        formatoAtendimento: agFormato,
        tipoComunicador: agFormato === 'online' ? agTipoComunicador : undefined,
        linkReuniao: agFormato === 'online' ? (agLinkReuniao || config?.linkReuniaoPadrao || undefined) : undefined,
        idPacoteCliente: agModalidade === 'pacote' ? agIdPacote : undefined,
        idAgendamentoOrigem: agModalidade === 'retorno' && agIdOrigem ? agIdOrigem : undefined,
        dataHoraInicio: inicioDt.toISOString(),
        dataHoraFim: fimDt ? fimDt.toISOString() : undefined,
        duracaoMin: duracaoCalculada,
        valorCobrado: agModalidade === 'individual' && agValor ? Number(agValor) : undefined,
        corHex: agCorHex,
        observacoes: agObs || undefined,
        repetir: agRepetirAtivo && agModalidade !== 'retorno'
          ? {
              ativo: true,
              tipo: agRepetirTipo,
              diasSemana: agRepetirTipo === 'dias_semana' ? agRepetirDias : undefined,
              quantidade: Number(agRepetirQtd) || 4
            }
          : undefined
      });
      setModalAgendamento(false);
      setAgIdCliente('');
      setAgNomeNovo('');
      setAgResponsavelNovo('');
      setAgWhatsappNovo('');
      setAgIdPacote('');
      setAgIdOrigem('');
      setAgLinkReuniao('');
      setAgObs('');
      setAgRepetirAtivo(false);
      if (encaixeListaEsperaId) {
        await AgendaService.atualizarListaEspera(encaixeListaEsperaId, { status: 'agendado' }).catch(
          () => undefined
        );
        setEncaixeListaEsperaId('');
      }
      const totalCriados = res.totalCriados || 1;
      const totalPulados = res.pulados?.length || 0;
      setAviso({
        tipo: 'success',
        texto:
          totalCriados > 1
            ? `${totalCriados} agendamentos recorrentes criados com sucesso!${totalPulados > 0 ? ` (${totalPulados} data(s) puladas por conflito/bloqueio)` : ''}`
            : agModalidade === 'pacote'
            ? 'Agendamento criado e 1 sessão descontada automaticamente do pacote!'
            : agModalidade === 'retorno'
            ? 'Retorno agendado (custo já incluso — R$ 0,00)!'
            : 'Agendamento individual registrado com sucesso!'
      });
      await carregarDados();
      if (res.whatsapp?.url) {
        // link já disponível no card para disparo manual
      }
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao agendar.' });
    }
  };

  const handleStatusAgendamento = async (id: string, novoStatus: string) => {
    try {
      const res = await AgendaService.atualizarStatusAgendamento(id, {
        status: novoStatus,
        estornarCreditoPacote: novoStatus.startsWith('cancelado')
      });
      const qtdCompativeis = res.sugestoesListaEspera?.length || 0;
      setAviso({
        tipo: qtdCompativeis > 0 ? 'info' : 'success',
        texto: novoStatus.startsWith('cancelado')
          ? qtdCompativeis > 0
            ? `Agendamento cancelado! ⚡ Há ${qtdCompativeis} cliente(s) na Lista de Espera compatíveis com este horário — acesse a aba Lista de Espera para oferecer a vaga no WhatsApp.`
            : 'Agendamento cancelado (crédito de pacote devolvido automaticamente, se aplicável).'
          : 'Status atualizado!'
      });
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao atualizar status.' });
    }
  };

  const handleEncaixarListaEspera = (item: ListaEsperaItem) => {
    setEncaixeListaEsperaId(item.id);
    setAgIdProfissional(item.idProfissional || '');
    setAgIdCliente(item.idCliente || '');
    if (!item.idCliente) {
      setAgNomeNovo(item.nomeCliente);
      setAgResponsavelNovo(item.responsavel || '');
      setAgWhatsappNovo(item.whatsapp);
    }
    setAgIdServico(item.idServico || '');
    setAgModalidade('individual');
    if (item.formatoPreferencia === 'online' || item.formatoPreferencia === 'presencial') {
      setAgFormato(item.formatoPreferencia);
    }
    const dataAlvo = item.dataDesejada || new Date().toISOString().slice(0, 10);
    const horaAlvo = item.horarioPreferenciaInicio || '14:00';
    definirHorarioAgendamento(`${dataAlvo}T${horaAlvo}`, obterDuracaoPadraoMin(item.idServico || ''));
    setAgObs(item.observacoes || 'Encaixe via Lista de Espera');
    setModalAgendamento(true);
  };

  const handleAlterarCorAgendamento = async (id: string, novaCorHex: string) => {
    try {
      await AgendaService.atualizarStatusAgendamento(id, { corHex: novaCorHex });
      setAviso({ tipo: 'success', texto: 'Cor do agendamento atualizada!' });
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao alterar cor.' });
    }
  };

  const abrirModalEditarAgendamento = (ag: AgendamentoItem) => {
    setAgEditando(ag);
    setEditInicio(formatarIsoLocal(new Date(ag.dataHoraInicio)));
    setEditFim(formatarIsoLocal(new Date(ag.dataHoraFim)));
    setEditFormato(ag.formatoAtendimento || 'presencial');
    setEditComunicador(ag.tipoComunicador || config?.tipoComunicadorPadrao || 'google_meet');
    setEditLink(ag.linkReuniao || config?.linkReuniaoPadrao || '');
    setEditValor(String(Number(ag.valorCobrado || 0)));
    setEditObs(ag.observacoes || '');
  };

  const editDuracaoCalculadaMin = calcularDuracaoMinutos(editInicio, editFim);

  const handleSalvarEdicaoAgendamento = async () => {
    if (!agEditando) return;
    if (!editInicio || !editFim || editDuracaoCalculadaMin === null || editDuracaoCalculadaMin <= 0) {
      setAviso({ tipo: 'error', texto: 'A data e hora final deve ser posterior ao início.' });
      return;
    }
    setEditSalvando(true);
    try {
      await AgendaService.reagendarAgendamento(agEditando.id, {
        dataHoraInicio: new Date(editInicio).toISOString(),
        dataHoraFim: new Date(editFim).toISOString(),
        formatoAtendimento: editFormato,
        tipoComunicador: editFormato === 'online' ? editComunicador : null,
        linkReuniao: editFormato === 'online' ? editLink || null : null,
        valorCobrado: agEditando.tipoAtendimento === 'individual' ? Number(editValor || 0) : undefined,
        observacoes: editObs || null
      });
      setAgEditando(null);
      setAviso({
        tipo: 'success',
        texto: '✅ Agendamento reagendado/atualizado! Você já pode enviar o novo horário ao cliente pelo WhatsApp.'
      });
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao reagendar agendamento.' });
    } finally {
      setEditSalvando(false);
    }
  };

  const handleCriarBloqueio = async () => {
    try {
      await AgendaService.criarBloqueio({
        titulo: bloqTitulo || 'Horário Bloqueado',
        idProfissional: bloqIdProfissional || null,
        diaInteiro: bloqDiaInteiro,
        data: bloqData,
        horaInicio: bloqDiaInteiro ? undefined : bloqHoraInicio,
        horaFim: bloqDiaInteiro ? undefined : bloqHoraFim,
        corHex: bloqCorHex,
        observacoes: bloqObs || undefined
      });
      setModalBloqueio(false);
      setBloqObs('');
      setAviso({
        tipo: 'success',
        texto: bloqDiaInteiro
          ? 'Dia inteiro bloqueado na agenda!'
          : `Horário ${bloqHoraInicio}–${bloqHoraFim} bloqueado na agenda!`
      });
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao criar bloqueio.' });
    }
  };

  const handleRemoverBloqueio = async (id: string) => {
    try {
      await AgendaService.removerBloqueio(id);
      setAviso({ tipo: 'success', texto: 'Bloqueio removido da agenda!' });
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao remover bloqueio.' });
    }
  };

  const handleCancelarSerieRecorrente = async (grupoId: string) => {
    try {
      const res = await AgendaService.cancelarSerieRecorrente(grupoId);
      setAviso({ tipo: 'success', texto: res.mensagem });
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao cancelar série recorrente.' });
    }
  };

  const handleAbrirRetornoDeAgendamento = (ag: AgendamentoItem) => {
    const dtOrigem = new Date(ag.dataHoraInicio);
    const dtFimOrigem = new Date(ag.dataHoraFim);
    const duracaoOrigemMin =
      !isNaN(dtFimOrigem.getTime()) && dtFimOrigem.getTime() > dtOrigem.getTime()
        ? Math.round((dtFimOrigem.getTime() - dtOrigem.getTime()) / 60000)
        : obterDuracaoPadraoMin(ag.idServico || '');
    const dtSugerida = new Date(dtOrigem);
    dtSugerida.setDate(dtSugerida.getDate() + 15);
    const inicioSugerido = formatarIsoLocal(dtSugerida);

    setAgModalidade('retorno');
    setAgFormato(ag.formatoAtendimento || 'presencial');
    setAgTipoComunicador(ag.tipoComunicador || config?.tipoComunicadorPadrao || 'google_meet');
    setAgLinkReuniao(ag.linkReuniao || config?.linkReuniaoPadrao || '');
    setAgIdProfissional(ag.idProfissional || '');
    setAgIdCliente(ag.idCliente || '');
    setAgIdServico(ag.idServico || '');
    setAgIdOrigem(ag.id);
    definirHorarioAgendamento(inicioSugerido, duracaoOrigemMin);
    setAgCorHex('#0284C7');
    setAgRepetirAtivo(false);
    setAgObs(`Retorno referente ao atendimento de ${dtOrigem.toLocaleDateString('pt-BR')}`);
    setModalAgendamento(true);
  };

  const handleCriarPacote = async () => {
    try {
      await AgendaService.criarPacote({
        idCliente: pacIdCliente,
        idServico: pacIdServico || undefined,
        titulo: pacTitulo,
        totalSessoes: Number(pacTotalSessoes),
        valorTotal: Number(pacValorTotal),
        pago: true,
        dataValidade: pacValidade || undefined
      });
      setModalPacote(false);
      setPacTitulo('');
      setAviso({ tipo: 'success', texto: 'Pacote de sessões criado com sucesso!' });
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao criar pacote.' });
    }
  };

  const handleCriarCliente = async () => {
    try {
      await AgendaService.criarCliente({
        nome: cliNome,
        responsavel: cliResponsavel || undefined,
        whatsapp: cliWhatsapp,
        email: cliEmail || undefined
      });
      setModalCliente(false);
      setCliNome('');
      setCliResponsavel('');
      setCliWhatsapp('');
      setCliEmail('');
      setAviso({ tipo: 'success', texto: 'Cliente cadastrado!' });
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao cadastrar cliente.' });
    }
  };

  const abrirModalNovoServico = () => {
    setSrvEditandoId(null);
    setSrvNome('');
    setSrvDuracao(String(config?.duracaoPadraoMin || 60));
    setSrvValor(String(Number(config?.valorAtendimentoPadrao ?? 100)));
    setSrvFormatoPadrao('presencial');
    setModalServico(true);
  };

  const abrirModalEditarServico = (s: ServicoItem) => {
    setSrvEditandoId(s.id);
    setSrvNome(s.nome);
    setSrvDuracao(String(s.duracaoMin));
    setSrvValor(String(Number(s.valorIndividual)));
    setSrvFormatoPadrao(s.formatoPadrao || 'presencial');
    setModalServico(true);
  };

  const handleSalvarServico = async () => {
    try {
      if (srvEditandoId) {
        await AgendaService.atualizarServico(srvEditandoId, {
          nome: srvNome,
          duracaoMin: Number(srvDuracao),
          valorIndividual: Number(srvValor),
          formatoPadrao: srvFormatoPadrao
        });
        setAviso({ tipo: 'success', texto: 'Serviço atualizado com sucesso!' });
      } else {
        await AgendaService.criarServico({
          nome: srvNome,
          duracaoMin: Number(srvDuracao),
          valorIndividual: Number(srvValor),
          formatoPadrao: srvFormatoPadrao
        });
        setAviso({ tipo: 'success', texto: 'Serviço cadastrado!' });
      }
      setModalServico(false);
      setSrvEditandoId(null);
      setSrvNome('');
      setSrvFormatoPadrao('presencial');
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao salvar serviço.' });
    }
  };

  const handleAlternarServicoAtivo = async (s: ServicoItem) => {
    try {
      await AgendaService.atualizarServico(s.id, { ativo: !s.ativo });
      setAviso({
        tipo: 'success',
        texto: s.ativo ? `Serviço "${s.nome}" desativado.` : `Serviço "${s.nome}" reativado!`
      });
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao atualizar status do serviço.' });
    }
  };

  const handleCriarProfissional = async () => {
    try {
      await AgendaService.criarProfissional({
        nome: profNome,
        especialidade: profEspecialidade || undefined,
        whatsapp: profWhatsapp || undefined,
        corHex: profCorHex
      });
      setModalProfissional(false);
      setProfNome('');
      setProfEspecialidade('');
      setProfWhatsapp('');
      setAviso({ tipo: 'success', texto: 'Novo profissional / agenda criado com sucesso!' });
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Não foi possível adicionar o profissional.' });
    }
  };

  const handleAlternarProfissionalAtivo = async (p: ProfissionalItem) => {
    try {
      await AgendaService.atualizarProfissional(p.id, { ativo: !p.ativo });
      setAviso({
        tipo: 'success',
        texto: p.ativo ? `Agenda de ${p.nome} desativada.` : `Agenda de ${p.nome} reativada!`
      });
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao atualizar profissional.' });
    }
  };

  const handleSalvarConfig = async () => {
    if (!config) return;
    try {
      await AgendaService.atualizarConfiguracao(config);
      setAviso({ tipo: 'success', texto: 'Configurações da agenda salvas!' });
      await carregarDados();
    } catch (err: any) {
      setAviso({ tipo: 'error', texto: err?.message || 'Erro ao salvar configurações.' });
    }
  };

  const profissionaisAtivos = profissionais.filter((p) => p.ativo);
  const agendamentosFiltrados = filtroProfissionalId
    ? agendamentos.filter((a) => a.idProfissional === filtroProfissionalId)
    : agendamentos;
  const bloqueiosFiltrados = filtroProfissionalId
    ? bloqueios.filter((b) => !b.idProfissional || b.idProfissional === filtroProfissionalId)
    : bloqueios;

  const pacotesDisponiveisParaCliente = pacotes.filter(
    (p) => p.status === 'ativo' && p.sessoesRestantes > 0 && (!agIdCliente || p.idCliente === agIdCliente)
  );

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="h4">{config?.nomeNegocio || usuario?.nomeNegocio || 'Minha Agenda'}</Typography>
            <Chip
              size="small"
              color="primary"
              label={config?.tipoPessoa === 'PJ' ? 'Pessoa Jurídica (PJ)' : 'Pessoa Física (PF)'}
            />
          </Stack>
          {linkPublicoAgenda && (
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
              {config?.permitirAgendamentoPublico !== false ? (
                <>
                  <Chip size="small" color="success" variant="outlined" label="Agenda Pública Ativa" />
                  <Typography variant="body2" color="text.secondary">
                    Link público: <strong>{linkPublicoAgenda}</strong>
                  </Typography>
                  <Tooltip title="Copiar link público">
                    <IconButton size="small" onClick={copiarLinkPublico}>
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Abrir página pública">
                    <IconButton
                      size="small"
                      onClick={() => window.open(linkPublicoAgenda, '_blank', 'noopener,noreferrer')}
                    >
                      <OpenInNewIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </>
              ) : (
                <>
                  <Chip size="small" variant="outlined" label="🔒 Agenda Privada (link público desativado)" />
                  <Button size="small" variant="text" onClick={() => setAba(5)}>
                    Ativar nas Configurações
                  </Button>
                </>
              )}
            </Stack>
          )}
        </Box>

        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
          <Button
            variant="outlined"
            color="error"
            startIcon={<BlockIcon />}
            onClick={() => setModalBloqueio(true)}
          >
            Bloquear Horário
          </Button>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={() => setModalPacote(true)}>
            Novo Pacote
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => abrirModalNovoAgendamento()}>
            Novo Agendamento
          </Button>
        </Stack>
      </Stack>

      {statusAssinatura?.emTrial && (
        <Alert
          severity={statusAssinatura.diasRestantesTrial <= 2 ? 'warning' : 'info'}
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => navigate('/assinatura')}>
              Assinar Agora
            </Button>
          }
        >
          <strong>Período de Avaliação Gratuita (7 dias):</strong> restam{' '}
          <strong>
            {statusAssinatura.diasRestantesTrial}{' '}
            {statusAssinatura.diasRestantesTrial === 1 ? 'dia' : 'dias'}
          </strong>{' '}
          com acesso completo. Escolha seu plano quando estiver pronto!
        </Alert>
      )}

      {origemDados === 'offline' && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Você está visualizando o cache local offline (IndexedDB). Alterações serão sincronizadas
          automaticamente quando a conexão retornar.
        </Alert>
      )}

      {aviso && (
        <Alert severity={aviso.tipo} sx={{ mb: 2 }} onClose={() => setAviso(null)}>
          {aviso.texto}
        </Alert>
      )}

      {/* KPIs */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                Horários Hoje
              </Typography>
              <Typography variant="h4" color="primary">
                {resumo?.agendamentosHoje ?? 0}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                Pacotes Ativos
              </Typography>
              <Typography variant="h4" color="secondary">
                {resumo?.pacotesAtivos ?? 0}
              </Typography>
              {(resumo?.pacotesAcabando ?? 0) > 0 && (
                <Chip
                  size="small"
                  color="warning"
                  label={`${resumo?.pacotesAcabando} quase acabando`}
                  sx={{ mt: 0.5 }}
                />
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                Avulsos no Mês
              </Typography>
              <Typography variant="h5" fontWeight={800}>
                R$ {(resumo?.receitaAvulsaMes ?? 0).toFixed(2).replace('.', ',')}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                Valor em Pacotes Ativos
              </Typography>
              <Typography variant="h5" fontWeight={800} color="success.main">
                R$ {(resumo?.receitaPacotesAtivos ?? 0).toFixed(2).replace('.', ',')}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Tabs value={aba} onChange={(_e, v) => setAba(v)} variant="scrollable" scrollButtons="auto" sx={{ mb: 3 }}>
        <Tab label={`Agendamentos (${agendamentos.length})`} />
        <Tab
          label={`Lista de Espera (${listaEspera.filter((i) => i.status === 'aguardando' || i.status === 'contatado').length})`}
        />
        <Tab label={`Pacotes (${pacotes.length})`} />
        <Tab label={`Clientes (${clientes.length})`} />
        <Tab label="Relatório Mensal" />
        <Tab label="Serviços & Config PF/PJ" />
      </Tabs>

      {carregando && <LinearProgress sx={{ mb: 2 }} />}

      {/* ABA 0: AGENDAMENTOS (CALENDÁRIO OU LISTA) */}
      {aba === 0 && (
        <Stack spacing={2}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
            <ToggleButtonGroup
              size="small"
              exclusive
              color="primary"
              value={modoAgenda}
              onChange={(_e, v) => v && setModoAgenda(v)}
            >
              <ToggleButton value="calendario">
                <CalendarMonthIcon fontSize="small" sx={{ mr: 0.5 }} /> Calendário
              </ToggleButton>
              <ToggleButton value="lista">
                <ViewListIcon fontSize="small" sx={{ mr: 0.5 }} /> Lista
              </ToggleButton>
            </ToggleButtonGroup>

            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              {profissionaisAtivos.length > 1 && (
                <>
                  <Chip
                    size="small"
                    clickable
                    label={`Todas as Agendas (${profissionaisAtivos.length})`}
                    color={!filtroProfissionalId ? 'primary' : 'default'}
                    onClick={() => setFiltroProfissionalId('')}
                  />
                  {profissionaisAtivos.map((p) => (
                    <Chip
                      key={p.id}
                      size="small"
                      clickable
                      label={p.nome}
                      onClick={() => setFiltroProfissionalId(p.id)}
                      sx={{
                        bgcolor: filtroProfissionalId === p.id ? p.corHex : undefined,
                        color: filtroProfissionalId === p.id ? '#fff' : undefined,
                        borderColor: p.corHex
                      }}
                      variant={filtroProfissionalId === p.id ? 'filled' : 'outlined'}
                    />
                  ))}
                </>
              )}
              {bloqueiosFiltrados.length > 0 && (
                <Chip
                  size="small"
                  color="error"
                  variant="outlined"
                  label={`${bloqueiosFiltrados.length} bloqueio(s)`}
                />
              )}
            </Stack>
          </Stack>

          {modoAgenda === 'calendario' ? (
            <AgendaCalendarioView
              agendamentos={agendamentosFiltrados}
              bloqueios={bloqueiosFiltrados}
              duracaoMinimaPadrao={config?.duracaoPadraoMin || 30}
              onAbrirNovoAgendamento={(dt) => abrirModalNovoAgendamento(dt)}
              onAbrirNovoBloqueio={(dataStr) => {
                if (dataStr) setBloqData(dataStr);
                setBloqIdProfissional(filtroProfissionalId || '');
                setModalBloqueio(true);
              }}
              onEnviarWhatsapp={(ag) => handleEnviarWhatsappManual(ag, 'lembrete')}
              onAtualizarStatus={handleStatusAgendamento}
              onAlterarCorAgendamento={handleAlterarCorAgendamento}
              onCancelarSerieRecorrente={handleCancelarSerieRecorrente}
              onAgendarRetorno={handleAbrirRetornoDeAgendamento}
              onEditarAgendamento={abrirModalEditarAgendamento}
              onRemoverBloqueio={handleRemoverBloqueio}
            />
          ) : agendamentosFiltrados.length === 0 && bloqueiosFiltrados.length === 0 ? (
            <Card>
              <CardContent sx={{ textAlign: 'center', py: 5 }}>
                <Typography color="text.secondary" gutterBottom>
                  Nenhum agendamento registrado ainda.
                </Typography>
                <Button variant="contained" onClick={() => abrirModalNovoAgendamento()}>
                  Criar Primeiro Agendamento
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              {bloqueiosFiltrados.map((b) => (
                <Card key={b.id} sx={{ borderLeft: `6px solid ${b.corHex}`, bgcolor: `${b.corHex}0D` }}>
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                      <Box>
                        <Typography variant="subtitle1" fontWeight={700}>
                          🚫 {b.titulo}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {b.diaInteiro
                            ? `Dia inteiro em ${new Date(b.dataHoraInicio).toLocaleDateString('pt-BR')}`
                            : `${new Date(b.dataHoraInicio).toLocaleString('pt-BR')} até ${new Date(b.dataHoraFim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`}
                        </Typography>
                      </Box>
                      <Button size="small" color="error" variant="outlined" onClick={() => handleRemoverBloqueio(b.id)}>
                        Remover Bloqueio
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
              {agendamentosFiltrados.map((ag) => {
                const dt = new Date(ag.dataHoraInicio);
                const cancelado = ag.status.startsWith('cancelado');
                const corAg = ag.corHex || ag.servico?.corHex || '#0F766E';
                return (
                  <Card key={ag.id} sx={{ opacity: cancelado ? 0.65 : 1, borderLeft: `6px solid ${corAg}` }}>
                    <CardContent>
                      <Grid container spacing={2} alignItems="center">
                        <Grid item xs={12} md={5}>
                          <Stack direction="row" spacing={1} alignItems="center" mb={0.5} flexWrap="wrap">
                            <Typography variant="h6">{ag.cliente?.nome || 'Cliente'}</Typography>
                            <Chip
                              size="small"
                              color={
                                ag.tipoAtendimento === 'pacote'
                                  ? 'secondary'
                                  : ag.tipoAtendimento === 'retorno'
                                  ? 'info'
                                  : 'default'
                              }
                              label={
                                ag.tipoAtendimento === 'pacote'
                                  ? `Pacote (${ag.pacote?.sessoesUtilizadas ?? 0}/${ag.pacote?.totalSessoes ?? 0})`
                                  : ag.tipoAtendimento === 'retorno'
                                  ? '🔄 Retorno (Incluso)'
                                  : 'Individual'
                              }
                            />
                            <Chip
                              size="small"
                              variant="outlined"
                              color={ag.formatoAtendimento === 'online' ? 'primary' : 'default'}
                              label={
                                ag.formatoAtendimento === 'online'
                                  ? `💻 Online · ${labelComunicadorOnline(ag.tipoComunicador)}`
                                  : '🏢 Presencial'
                              }
                            />
                            <Chip
                              size="small"
                              color={
                                ag.status === 'concluido'
                                  ? 'success'
                                  : cancelado
                                  ? 'error'
                                  : 'primary'
                              }
                              label={ag.status.replace('_', ' ')}
                            />
                            {ag.confirmadoClienteEm && !cancelado && (
                              <Chip size="small" color="success" variant="outlined" label="✅ Presença confirmada" />
                            )}
                          </Stack>
                          <Typography variant="body2" color="text.secondary">
                            {dt.toLocaleDateString('pt-BR', {
                              weekday: 'short',
                              day: '2-digit',
                              month: '2-digit'
                            })}{' '}
                            · {dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} às{' '}
                            {new Date(ag.dataHoraFim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} ·{' '}
                            {ag.servico?.nome || 'Atendimento'}
                            {ag.cliente?.responsavel ? ` · Resp.: ${ag.cliente.responsavel}` : ''}
                          </Typography>
                          {ag.lembreteEnviadoEm && (
                            <Typography variant="caption" color="success.main">
                              WhatsApp enviado em{' '}
                              {new Date(ag.lembreteEnviadoEm).toLocaleString('pt-BR')}
                            </Typography>
                          )}
                        </Grid>

                        <Grid item xs={12} md={7}>
                          <Stack direction="row" spacing={1} justifyContent={{ md: 'flex-end' }} flexWrap="wrap">
                            <Button
                              size="small"
                              variant="contained"
                              sx={{ bgcolor: '#16A34A', '&:hover': { bgcolor: '#15803D' } }}
                              startIcon={<WhatsAppIcon />}
                              onClick={() => handleEnviarWhatsappManual(ag, 'lembrete')}
                            >
                              Lembrete WhatsApp
                            </Button>
                            {!cancelado && ag.tipoAtendimento !== 'retorno' && (
                              <Button
                                size="small"
                                variant="outlined"
                                color="info"
                                startIcon={<ReplayIcon />}
                                onClick={() => handleAbrirRetornoDeAgendamento(ag)}
                              >
                                Retorno
                              </Button>
                            )}
                            {!cancelado && (
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => abrirModalEditarAgendamento(ag)}
                              >
                                Reagendar
                              </Button>
                            )}
                            {!cancelado && ag.status !== 'concluido' && (
                              <>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="success"
                                  startIcon={<CheckCircleIcon />}
                                  onClick={() => handleStatusAgendamento(ag.id, 'concluido')}
                                >
                                  Concluir
                                </Button>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="error"
                                  startIcon={<CancelIcon />}
                                  onClick={() => handleStatusAgendamento(ag.id, 'cancelado_proprietario')}
                                >
                                  Cancelar
                                </Button>
                              </>
                            )}
                          </Stack>
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                );
              })}
            </>
          )}
        </Stack>
      )}

      {/* ABA 1: LISTA DE ESPERA POR PROFISSIONAL */}
      {aba === 1 && (
        <ListaEsperaView
          itens={listaEspera}
          profissionais={profissionaisAtivos}
          clientes={clientes}
          servicos={servicos}
          nomeNegocio={config?.nomeNegocio || usuario?.nomeNegocio || 'Minha Agenda'}
          slugPublico={config?.slugPublico}
          onRecarregar={carregarDados}
          onEncaixarNaAgenda={handleEncaixarListaEspera}
          onAviso={setAviso}
        />
      )}

      {/* ABA 2: PACOTES DE SESSÕES */}
      {aba === 2 && (
        <Grid container spacing={2}>
          {pacotes.length === 0 ? (
            <Grid item xs={12}>
              <Card>
                <CardContent sx={{ textAlign: 'center', py: 5 }}>
                  <Typography color="text.secondary" gutterBottom>
                    Você ainda não cadastrou pacotes de sessões para seus clientes.
                  </Typography>
                  <Button variant="contained" onClick={() => setModalPacote(true)}>
                    Criar Primeiro Pacote
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ) : (
            pacotes.map((pac) => {
              const progresso = Math.min(100, (pac.sessoesUtilizadas / pac.totalSessoes) * 100);
              return (
                <Grid item xs={12} md={6} key={pac.id}>
                  <Card>
                    <CardContent>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                        <Typography variant="h6">{pac.titulo}</Typography>
                        <Chip
                          size="small"
                          color={
                            pac.status === 'ativo'
                              ? pac.sessoesRestantes <= 1
                                ? 'warning'
                                : 'success'
                              : 'default'
                          }
                          label={
                            pac.status === 'ativo'
                              ? `${pac.sessoesRestantes} restantes`
                              : pac.status
                          }
                        />
                      </Stack>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        Cliente: <strong>{pac.cliente?.nome}</strong> · Valor: R${' '}
                        {Number(pac.valorTotal).toFixed(2).replace('.', ',')}
                      </Typography>
                      <Box sx={{ my: 1.5 }}>
                        <Stack direction="row" justifyContent="space-between" mb={0.5}>
                          <Typography variant="caption">
                            Utilizadas: {pac.sessoesUtilizadas} / {pac.totalSessoes}
                          </Typography>
                          <Typography variant="caption">{Math.round(progresso)}%</Typography>
                        </Stack>
                        <LinearProgress variant="determinate" value={progresso} sx={{ height: 8, borderRadius: 4 }} />
                      </Box>
                      {pac.dataValidade && (
                        <Typography variant="caption" color="text.secondary">
                          Validade: {pac.dataValidade}
                        </Typography>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              );
            })
          )}
        </Grid>
      )}

      {/* ABA 3: CLIENTES */}
      {aba === 3 && (
        <Stack spacing={2}>
          <Box>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setModalCliente(true)}>
              Cadastrar Cliente
            </Button>
          </Box>
          <Grid container spacing={2}>
            {clientes.map((c) => (
              <Grid item xs={12} sm={6} md={4} key={c.id}>
                <Card>
                  <CardContent>
                    <Typography variant="h6">{c.nome}</Typography>
                    {c.responsavel && (
                      <Typography variant="body2" color="primary.dark" fontWeight={600}>
                        Responsável: {c.responsavel}
                      </Typography>
                    )}
                    <Typography variant="body2" color="text.secondary">
                      WhatsApp: {c.whatsapp}
                    </Typography>
                    {c.email && (
                      <Typography variant="caption" color="text.secondary">
                        {c.email}
                      </Typography>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Stack>
      )}

      {/* ABA 4: RELATÓRIO MENSAL & PREVISÃO FINANCEIRA */}
      {aba === 4 && <RelatorioMensalView profissionais={profissionaisAtivos} />}

      {/* ABA 5: SERVIÇOS & CONFIGURAÇÕES PF/PJ */}
      {aba === 5 && (
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ sm: 'center' }}
                  mb={2}
                  gap={1}
                >
                  <Box>
                    <Typography variant="h6">
                      👥 Profissionais & Agendas Distintas (
                      {capacidadeProf?.ativos ?? profissionaisAtivos.length} /{' '}
                      {(capacidadeProf?.limiteProfissionais ?? 1) >= 999
                        ? 'Ilimitado'
                        : capacidadeProf?.limiteProfissionais ?? 1}
                      )
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Em contas PJ, nomeie cada profissional da equipe com agenda independente conforme a
                      capacidade do seu plano.
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1}>
                    {(capacidadeProf?.vagasDisponiveis ?? 0) > 0 ? (
                      <Button variant="contained" startIcon={<AddIcon />} onClick={() => setModalProfissional(true)}>
                        Adicionar Profissional
                      </Button>
                    ) : (
                      <Button variant="contained" color="secondary" onClick={() => navigate('/assinatura')}>
                        Aumentar Capacidade (Upgrade PJ)
                      </Button>
                    )}
                  </Stack>
                </Stack>

                <Grid container spacing={2}>
                  {profissionais.map((p) => (
                    <Grid item xs={12} sm={6} md={4} key={p.id}>
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 2,
                          border: '1px solid #E2E8F0',
                          borderLeft: `6px solid ${p.corHex}`,
                          opacity: p.ativo ? 1 : 0.6
                        }}
                      >
                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                          <Typography fontWeight={700}>{p.nome}</Typography>
                          <Chip
                            size="small"
                            color={p.ativo ? 'success' : 'default'}
                            label={p.padrao ? 'Principal' : p.ativo ? 'Ativo' : 'Inativo'}
                          />
                        </Stack>
                        {p.especialidade && (
                          <Typography variant="body2" color="text.secondary">
                            {p.especialidade}
                          </Typography>
                        )}
                        {!p.padrao && (
                          <Button
                            size="small"
                            sx={{ mt: 1 }}
                            color={p.ativo ? 'error' : 'primary'}
                            onClick={() => handleAlternarProfissionalAtivo(p)}
                          >
                            {p.ativo ? 'Desativar Agenda' : 'Reativar Agenda'}
                          </Button>
                        )}
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h6">Meus Serviços</Typography>
                  <Button size="small" variant="contained" onClick={abrirModalNovoServico}>
                    Adicionar
                  </Button>
                </Stack>
                <Stack spacing={1.5}>
                  {servicos.map((s) => (
                    <Box
                      key={s.id}
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        border: '1px solid #E2E8F0',
                        opacity: s.ativo ? 1 : 0.6
                      }}
                    >
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="flex-start"
                        spacing={1}
                      >
                        <Box>
                          <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
                            <Typography fontWeight={700}>{s.nome}</Typography>
                            {!s.ativo && <Chip size="small" label="Inativo" />}
                          </Stack>
                          <Typography variant="body2" color="text.secondary">
                            {s.duracaoMin} min · R$ {Number(s.valorIndividual).toFixed(2).replace('.', ',')} ·{' '}
                            {s.formatoPadrao === 'online'
                              ? '💻 Online'
                              : s.formatoPadrao === 'ambos'
                              ? '🏢/💻 Presencial ou Online'
                              : '🏢 Presencial'}
                          </Typography>
                        </Box>
                        <Stack direction="row" spacing={0.5} flexShrink={0}>
                          <Button size="small" variant="outlined" onClick={() => abrirModalEditarServico(s)}>
                            Editar
                          </Button>
                          <Button
                            size="small"
                            color={s.ativo ? 'inherit' : 'success'}
                            onClick={() => handleAlternarServicoAtivo(s)}
                          >
                            {s.ativo ? 'Desativar' : 'Ativar'}
                          </Button>
                        </Stack>
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            {config && (
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Configurações da Agenda (PF / PJ)
                  </Typography>
                  <Stack spacing={2}>
                    <ToggleButtonGroup
                      exclusive
                      fullWidth
                      color="primary"
                      value={config.tipoPessoa}
                      onChange={(_e, val) => val && setConfig({ ...config, tipoPessoa: val })}
                    >
                      <ToggleButton value="PF">Pessoa Física (CPF)</ToggleButton>
                      <ToggleButton value="PJ">Pessoa Jurídica (CNPJ)</ToggleButton>
                    </ToggleButtonGroup>
                    <TextField
                      label="Nome da Agenda / Negócio"
                      fullWidth
                      value={config.nomeNegocio}
                      onChange={(e) => setConfig({ ...config, nomeNegocio: e.target.value })}
                    />
                    <TextField
                      label={config.tipoPessoa === 'PJ' ? 'CNPJ' : 'CPF'}
                      fullWidth
                      value={config.documento || ''}
                      onChange={(e) => setConfig({ ...config, documento: e.target.value })}
                    />
                    <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid #E2E8F0', bgcolor: '#F8FAFC' }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={config.permitirAgendamentoPublico !== false}
                            onChange={(e) =>
                              setConfig({ ...config, permitirAgendamentoPublico: e.target.checked })
                            }
                            color="primary"
                          />
                        }
                        label={
                          <Typography variant="subtitle2" fontWeight={700}>
                            Permitir agenda pública compartilhável (Opcional)
                          </Typography>
                        }
                      />
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                        {config.permitirAgendamentoPublico !== false
                          ? 'Ativada: quem tiver seu link público pode ver apenas os horários livres e registrar reservas sozinho enquanto você trabalha.'
                          : 'Desativada (modo privado): o link público fica bloqueado para novos agendamentos e somente você registra horários no painel.'}
                      </Typography>
                    </Box>
                    <TextField
                      label="Endereço público da agenda (slug)"
                      fullWidth
                      disabled={config.permitirAgendamentoPublico === false}
                      value={config.slugPublico}
                      onChange={(e) => setConfig({ ...config, slugPublico: e.target.value })}
                    />
                    <TextField
                      label="Endereço físico / local de atendimento (Presencial)"
                      fullWidth
                      value={config.endereco || ''}
                      onChange={(e) => setConfig({ ...config, endereco: e.target.value })}
                    />
                    <TextField
                      select
                      label="Comunicador Online Padrão"
                      fullWidth
                      value={config.tipoComunicadorPadrao || 'google_meet'}
                      onChange={(e) => setConfig({ ...config, tipoComunicadorPadrao: e.target.value })}
                    >
                      {COMUNICADORES_ONLINE.map((c) => (
                        <MenuItem key={c.valor} value={c.valor}>
                          {c.label}
                        </MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      label="Link / URL padrão da sala online (Meet, Teams, Zoom...)"
                      placeholder="https://meet.google.com/... ou https://teams.microsoft.com/..."
                      fullWidth
                      value={config.linkReuniaoPadrao || ''}
                      onChange={(e) => {
                        const url = e.target.value;
                        const detectado = detectarComunicadorPorUrl(url);
                        setConfig({
                          ...config,
                          linkReuniaoPadrao: url,
                          ...(detectado ? { tipoComunicadorPadrao: detectado } : {})
                        });
                      }}
                    />
                    <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid #E2E8F0', bgcolor: '#F8FAFC' }}>
                      <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                        💰 Valor padrão e tempo mínimo de atendimento
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.25 }}>
                        Define o valor padrão das sessões (atualiza automaticamente o serviço &quot;Atendimento Padrão&quot;) e habilita horários fracionados (ex.: 09:00, 09:30, 10:00).
                      </Typography>
                      <TextField
                        label="Valor de atendimento padrão (R$)"
                        type="number"
                        fullWidth
                        inputProps={{ min: 0, step: 0.01 }}
                        value={config.valorAtendimentoPadrao ?? 100}
                        onChange={(e) =>
                          setConfig({ ...config, valorAtendimentoPadrao: e.target.value })
                        }
                        sx={{ mb: 1.5, bgcolor: '#FFFFFF' }}
                      />
                      <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                        {DURACOES_MINIMAS_CONFIG.map((min) => (
                          <Chip
                            key={min}
                            size="small"
                            label={`${min} min`}
                            color={config.duracaoPadraoMin === min ? 'primary' : 'default'}
                            variant={config.duracaoPadraoMin === min ? 'filled' : 'outlined'}
                            onClick={() => setConfig({ ...config, duracaoPadraoMin: min })}
                          />
                        ))}
                      </Stack>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                        <TextField
                          label="Tempo mínimo / padrão (min)"
                          type="number"
                          fullWidth
                          inputProps={{ min: 5, max: 480, step: 5 }}
                          value={config.duracaoPadraoMin}
                          onChange={(e) =>
                            setConfig({ ...config, duracaoPadraoMin: Number(e.target.value) || 30 })
                          }
                        />
                        <TextField
                          label="Intervalo entre sessões (min)"
                          type="number"
                          fullWidth
                          inputProps={{ min: 0, max: 120, step: 5 }}
                          value={config.intervaloEntreSessoesMin}
                          onChange={(e) =>
                            setConfig({ ...config, intervaloEntreSessoesMin: Math.max(0, Number(e.target.value) || 0) })
                          }
                        />
                      </Stack>
                    </Box>
                    <TextField
                      label="Antecedência mínima para cliente desmarcar (horas)"
                      type="number"
                      fullWidth
                      value={config.antecedenciaCancelamentoHoras}
                      onChange={(e) =>
                        setConfig({ ...config, antecedenciaCancelamentoHoras: Number(e.target.value) })
                      }
                    />
                    <Button variant="contained" onClick={handleSalvarConfig}>
                      Salvar Configurações
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            )}
          </Grid>

          {config && (
            <Grid item xs={12}>
              <HorariosFuncionamentoCard
                config={config}
                onAtualizarConfigLocal={(nova) => setConfig(nova)}
                onAviso={setAviso}
              />
            </Grid>
          )}

          {config && (
            <Grid item xs={12}>
              <IntegracaoCalendarioCard
                config={config}
                profissionais={profissionaisAtivos}
                onAtualizarConfigLocal={(nova) => setConfig(nova)}
                onAviso={setAviso}
              />
            </Grid>
          )}

          <Grid item xs={12}>
            <PrivacidadeLgpdCard onAviso={setAviso} />
          </Grid>

          {config && (
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ sm: 'center' }}
                    mb={2}
                    gap={1}
                  >
                    <Box>
                      <Typography variant="h6">Mini Página de Apresentação (&quot;Sobre&quot;)</Typography>
                      <Typography variant="body2" color="text.secondary">
                        Exibida automaticamente na aba &quot;Sobre&quot; quando você compartilha sua agenda ou envia um lembrete.
                      </Typography>
                    </Box>
                    {linkPublicoAgenda && (
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<OpenInNewIcon />}
                        onClick={() => window.open(`${linkPublicoAgenda}?aba=sobre`, '_blank', 'noopener,noreferrer')}
                      >
                        Visualizar Aba Sobre
                      </Button>
                    )}
                  </Stack>

                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Título de Apresentação"
                        placeholder="Ex.: Especialista em Tênis Infantil e Performance"
                        fullWidth
                        value={config.sobreTitulo || ''}
                        onChange={(e) => setConfig({ ...config, sobreTitulo: e.target.value })}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Especialidades (separadas por vírgula)"
                        placeholder="Ex.: Aulas Individuais, Pacotes Mensais, Preparação Física"
                        fullWidth
                        value={config.sobreEspecialidades || ''}
                        onChange={(e) => setConfig({ ...config, sobreEspecialidades: e.target.value })}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        label="Sobre você / seu negócio (Biografia)"
                        placeholder="Conte sua experiência, formação, metodologia de atendimento e diferenciais..."
                        fullWidth
                        multiline
                        rows={4}
                        value={config.sobreBio || ''}
                        onChange={(e) => setConfig({ ...config, sobreBio: e.target.value })}
                      />
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <TextField
                        label="URL da Foto ou Logo (opcional)"
                        placeholder="https://..."
                        fullWidth
                        value={config.sobreFotoUrl || ''}
                        onChange={(e) => setConfig({ ...config, sobreFotoUrl: e.target.value })}
                      />
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <TextField
                        label="Instagram (opcional)"
                        placeholder="@seuinstagram"
                        fullWidth
                        value={config.sobreInstagram || ''}
                        onChange={(e) => setConfig({ ...config, sobreInstagram: e.target.value })}
                      />
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <TextField
                        label="Site / Portfólio (opcional)"
                        placeholder="https://seusite.com.br"
                        fullWidth
                        value={config.sobreSite || ''}
                        onChange={(e) => setConfig({ ...config, sobreSite: e.target.value })}
                      />
                    </Grid>
                  </Grid>

                  <Box sx={{ mt: 2 }}>
                    <Button variant="contained" onClick={handleSalvarConfig}>
                      Salvar Mini Página Sobre
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )}

          {config && (
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ sm: 'center' }}
                    mb={2}
                    gap={1}
                  >
                    <Box>
                      <Typography variant="h6">
                        📲 Integração WhatsApp (Manual Grátis vs. API Oficial Meta)
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        O modo <strong>Manual (wa.me)</strong> é sempre gratuito, ilimitado e com 0% risco de bloqueio.
                        Quando a API Oficial Meta (ex.: número BR DID) estiver ativa, planos elegíveis podem disparar direto pela API.
                      </Typography>
                    </Box>
                    <Chip
                      color={statusWhatsapp?.oficialConfiguradoNoServidor ? 'success' : 'default'}
                      label={
                        statusWhatsapp?.oficialConfiguradoNoServidor
                          ? `API Oficial Meta: Ativa (${statusWhatsapp.restantesOficial}/${statusWhatsapp.cotaMensalOficial} restantes)`
                          : 'API Oficial Meta: Pronta (aguardando credenciais)'
                      }
                    />
                  </Stack>

                  <Stack spacing={2}>
                    <ToggleButtonGroup
                      exclusive
                      size="small"
                      color="primary"
                      value={config.whatsappModoEnvio || 'manual'}
                      onChange={(_e, val) =>
                        val && setConfig({ ...config, whatsappModoEnvio: val })
                      }
                    >
                      <ToggleButton value="manual">
                        ✅ Manual (wa.me — Grátis & Ilimitado)
                      </ToggleButton>
                      <ToggleButton value="oficial_meta">
                        🚀 API Oficial Meta (Cloud API · com fallback manual)
                      </ToggleButton>
                    </ToggleButtonGroup>

                    <TextField
                      select
                      size="small"
                      label="Antecedência sugerida para lembrete (horas)"
                      sx={{ maxWidth: 320 }}
                      value={config.whatsappAntecedenciaLembreteHoras || 24}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          whatsappAntecedenciaLembreteHoras: Number(e.target.value)
                        })
                      }
                    >
                      <MenuItem value={2}>2 horas antes</MenuItem>
                      <MenuItem value={12}>12 horas antes</MenuItem>
                      <MenuItem value={24}>24 horas antes (recomendado)</MenuItem>
                      <MenuItem value={48}>48 horas antes</MenuItem>
                    </TextField>

                    {config.whatsappModoEnvio === 'oficial_meta' &&
                      !statusWhatsapp?.oficialConfiguradoNoServidor && (
                        <Alert severity="info">
                          A API Oficial Meta ainda não possui token/número configurado no servidor.
                          Enquanto isso, todos os envios continuarão funcionando automaticamente pelo{' '}
                          <strong>modo Manual gratuito (wa.me)</strong> sem nenhuma interrupção.
                        </Alert>
                      )}

                    <Box>
                      <Button variant="contained" onClick={handleSalvarConfig}>
                        Salvar Preferência de WhatsApp
                      </Button>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>
      )}

      {/* MODAL NOVO AGENDAMENTO */}
      <Dialog open={modalAgendamento} onClose={() => setModalAgendamento(false)} fullWidth maxWidth="sm">
        <DialogTitle>Novo Agendamento (Individual, Pacote ou Retorno)</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              color="primary"
              value={agModalidade}
              onChange={(_e, val) => {
                if (!val) return;
                setAgModalidade(val);
                if (val === 'retorno') {
                  setAgValor('0');
                  setAgRepetirAtivo(false);
                  if (agCorHex === '#0F766E') setAgCorHex('#0284C7');
                } else if (val === 'individual') {
                  setAgValor(String(obterValorPadraoAtendimento(agIdServico)));
                }
              }}
            >
              <ToggleButton value="individual">Individual</ToggleButton>
              <ToggleButton value="pacote">Sessão de Pacote</ToggleButton>
              <ToggleButton value="retorno">🔄 Retorno (Incluso)</ToggleButton>
            </ToggleButtonGroup>

            <ToggleButtonGroup
              exclusive
              fullWidth
              size="small"
              color="secondary"
              value={agFormato}
              onChange={(_e, val) => {
                if (!val) return;
                setAgFormato(val);
                if (val === 'online') {
                  if (!agLinkReuniao && config?.linkReuniaoPadrao) {
                    setAgLinkReuniao(config.linkReuniaoPadrao);
                  }
                  if (config?.tipoComunicadorPadrao) {
                    setAgTipoComunicador(config.tipoComunicadorPadrao);
                  }
                }
              }}
            >
              <ToggleButton value="presencial">🏢 Presencial</ToggleButton>
              <ToggleButton value="online">💻 Online</ToggleButton>
            </ToggleButtonGroup>

            {agFormato === 'online' && (
              <Stack spacing={1.5}>
                <TextField
                  select
                  label="Tipo de Comunicador Online"
                  fullWidth
                  value={agTipoComunicador}
                  onChange={(e) => setAgTipoComunicador(e.target.value)}
                >
                  {COMUNICADORES_ONLINE.map((c) => (
                    <MenuItem key={c.valor} value={c.valor}>
                      {c.label}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  label="Link / URL da Sala Online"
                  placeholder="https://meet.google.com/... ou https://teams.microsoft.com/..."
                  fullWidth
                  value={agLinkReuniao}
                  onChange={(e) => {
                    const url = e.target.value;
                    setAgLinkReuniao(url);
                    const detectado = detectarComunicadorPorUrl(url);
                    if (detectado) setAgTipoComunicador(detectado);
                  }}
                />
              </Stack>
            )}

            {profissionaisAtivos.length > 1 && (
              <TextField
                select
                label="Profissional / Agenda"
                fullWidth
                value={agIdProfissional}
                onChange={(e) => {
                  const pId = e.target.value;
                  setAgIdProfissional(pId);
                  const prof = profissionaisAtivos.find((x) => x.id === pId);
                  if (prof?.corHex) setAgCorHex(prof.corHex);
                }}
              >
                {profissionaisAtivos.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.nome} {p.especialidade ? `(${p.especialidade})` : ''}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <TextField
              select
              label="Cliente Cadastrado (ou deixe vazio para novo)"
              fullWidth
              value={agIdCliente}
              onChange={(e) => setAgIdCliente(e.target.value)}
            >
              <MenuItem value="">+ Novo cliente rápido</MenuItem>
              {clientes.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.nome} ({c.whatsapp})
                </MenuItem>
              ))}
            </TextField>

            {!agIdCliente && (
              <>
                <TextField
                  label="Nome do Cliente / Aluno / Paciente"
                  required
                  fullWidth
                  value={agNomeNovo}
                  onChange={(e) => setAgNomeNovo(e.target.value)}
                />
                <TextField
                  label="Responsável (opcional — ex.: pai, mãe ou tutor)"
                  fullWidth
                  value={agResponsavelNovo}
                  onChange={(e) => setAgResponsavelNovo(e.target.value)}
                />
                <TextField
                  label="WhatsApp do Cliente ou Responsável"
                  required
                  fullWidth
                  value={agWhatsappNovo}
                  onChange={(e) => setAgWhatsappNovo(e.target.value)}
                />
              </>
            )}

            <TextField
              select
              label="Serviço"
              fullWidth
              value={agIdServico}
              onChange={(e) => {
                const novoIdSrv = e.target.value;
                setAgIdServico(novoIdSrv);
                const srv = servicos.find((s) => s.id === novoIdSrv);
                if (srv) {
                  if (agDataHora) {
                    setAgDataHoraFim(somarMinutosIsoLocal(agDataHora, srv.duracaoMin));
                  }
                  if (agModalidade === 'individual') {
                    setAgValor(String(Number(srv.valorIndividual || 0)));
                  }
                }
              }}
            >
              {servicos.map((s) => (
                <MenuItem key={s.id} value={s.id}>
                  {s.nome} ({s.duracaoMin} min - R$ {s.valorIndividual})
                </MenuItem>
              ))}
            </TextField>

            {agModalidade === 'pacote' ? (
              <TextField
                select
                label="Pacote Ativo do Cliente"
                required
                fullWidth
                value={agIdPacote}
                onChange={(e) => setAgIdPacote(e.target.value)}
              >
                {pacotesDisponiveisParaCliente.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.titulo} — {p.cliente?.nome} ({p.sessoesRestantes} sessões restantes)
                  </MenuItem>
                ))}
              </TextField>
            ) : agModalidade === 'retorno' ? (
              <Alert severity="info">
                <strong>🔄 Retorno com custo já incluso (R$ 0,00):</strong> bloqueia o horário normalmente
                na agenda sem cobrar novamente, sem descontar de pacotes e sem inflar a previsão financeira mensal.
              </Alert>
            ) : (
              <TextField
                label="Valor do Atendimento Individual (R$)"
                type="number"
                fullWidth
                value={agValor}
                onChange={(e) => setAgValor(e.target.value)}
              />
            )}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                label="Data e Hora Início"
                type="datetime-local"
                InputLabelProps={{ shrink: true }}
                required
                fullWidth
                value={agDataHora}
                onChange={(e) => {
                  const novoInicio = e.target.value;
                  const duracaoAtual =
                    agDuracaoCalculadaMin && agDuracaoCalculadaMin > 0
                      ? agDuracaoCalculadaMin
                      : obterDuracaoPadraoMin();
                  setAgDataHora(novoInicio);
                  if (novoInicio) {
                    setAgDataHoraFim(somarMinutosIsoLocal(novoInicio, duracaoAtual));
                  }
                }}
              />
              <TextField
                label="Data e Hora Fim"
                type="datetime-local"
                InputLabelProps={{ shrink: true }}
                inputProps={{ min: agDataHora || undefined }}
                required
                fullWidth
                value={agDataHoraFim}
                error={Boolean(agDataHora && agDataHoraFim && (agDuracaoCalculadaMin ?? 0) <= 0)}
                helperText={
                  agDataHora && agDataHoraFim && (agDuracaoCalculadaMin ?? 0) <= 0
                    ? 'A data/hora final deve ser maior que o início.'
                    : undefined
                }
                onChange={(e) => setAgDataHoraFim(e.target.value)}
              />
            </Stack>

            <Box sx={{ p: 1.25, borderRadius: 2, border: '1px solid #E2E8F0', bgcolor: '#F8FAFC' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={0.5} sx={{ mb: 1 }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  ⏱️ Ajuste rápido da duração (define o horário final):
                </Typography>
                {agDuracaoCalculadaMin !== null && agDuracaoCalculadaMin > 0 && (
                  <Chip
                    size="small"
                    color="primary"
                    variant="outlined"
                    label={`Duração: ${formatarDuracaoMinutos(agDuracaoCalculadaMin)}`}
                    sx={{ height: 22, fontWeight: 700 }}
                  />
                )}
              </Stack>
              <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap>
                {DURACOES_RAPIDAS_MIN.map((min) => (
                  <Chip
                    key={min}
                    size="small"
                    label={formatarDuracaoMinutos(min)}
                    color={agDuracaoCalculadaMin === min ? 'primary' : 'default'}
                    variant={agDuracaoCalculadaMin === min ? 'filled' : 'outlined'}
                    disabled={!agDataHora}
                    onClick={() => {
                      if (agDataHora) {
                        setAgDataHoraFim(somarMinutosIsoLocal(agDataHora, min));
                      }
                    }}
                  />
                ))}
              </Stack>
            </Box>

            <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid #E2E8F0', bgcolor: '#F8FAFC' }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={agRepetirAtivo}
                    onChange={(e) => setAgRepetirAtivo(e.target.checked)}
                    color="primary"
                  />
                }
                label="🔁 Repetir agendamento (ex.: toda semana / dias da semana)"
              />

              {agRepetirAtivo && (
                <Stack spacing={1.5} sx={{ mt: 1.5 }}>
                  <TextField
                    select
                    label="Frequência da Repetição"
                    size="small"
                    fullWidth
                    value={agRepetirTipo}
                    onChange={(e) =>
                      setAgRepetirTipo(e.target.value as 'semanal' | 'quinzenal' | 'dias_semana' | 'mensal')
                    }
                  >
                    <MenuItem value="semanal">Semanal (mesmo dia da semana)</MenuItem>
                    <MenuItem value="dias_semana">Escolher dias da semana (ex.: Ter e Qui)</MenuItem>
                    <MenuItem value="quinzenal">Quinzenal (a cada 14 dias)</MenuItem>
                    <MenuItem value="mensal">Mensal (mesmo dia do mês)</MenuItem>
                  </TextField>

                  {agRepetirTipo === 'dias_semana' && (
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                        Selecione os dias da semana:
                      </Typography>
                      <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                        {DIAS_SEMANA_OPTS.map((d) => {
                          const selecionado = agRepetirDias.includes(d.valor);
                          return (
                            <Chip
                              key={d.valor}
                              label={d.label}
                              size="small"
                              clickable
                              color={selecionado ? 'primary' : 'default'}
                              onClick={() =>
                                setAgRepetirDias((prev) =>
                                  prev.includes(d.valor)
                                    ? prev.filter((x) => x !== d.valor)
                                    : [...prev, d.valor].sort()
                                )
                              }
                            />
                          );
                        })}
                      </Stack>
                    </Box>
                  )}

                  <TextField
                    label="Quantidade total de sessões na série (2 a 52)"
                    type="number"
                    size="small"
                    fullWidth
                    inputProps={{ min: 2, max: 52 }}
                    value={agRepetirQtd}
                    onChange={(e) => setAgRepetirQtd(e.target.value)}
                  />

                  {(() => {
                    const qtdNum = Math.min(52, Math.max(2, Number(agRepetirQtd) || 4));
                    const srvSel = servicos.find((s) => s.id === agIdServico);
                    const valorUnit =
                      agModalidade === 'individual'
                        ? Number(agValor || srvSel?.valorIndividual || 0)
                        : 0;
                    return (
                      <Alert severity="info" sx={{ py: 0.5 }}>
                        Serão criadas até <strong>{qtdNum} ocorrências</strong>
                        {agModalidade === 'individual' && valorUnit > 0
                          ? ` · Valor estimado da série: R$ ${(qtdNum * valorUnit).toFixed(2).replace('.', ',')}`
                          : agModalidade === 'pacote'
                          ? ' (limitado ao saldo de sessões do pacote selecionado).'
                          : '.'}
                      </Alert>
                    );
                  })()}
                </Stack>
              )}
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                Cor deste agendamento no calendário
              </Typography>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                {CORES_AGENDAMENTO.map((c) => (
                  <Tooltip title={c.nome} key={c.hex}>
                    <Box
                      onClick={() => setAgCorHex(c.hex)}
                      sx={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        bgcolor: c.hex,
                        cursor: 'pointer',
                        border: agCorHex === c.hex ? '3px solid #0F172A' : '2px solid #FFFFFF',
                        boxShadow: '0 0 0 1px #CBD5E1'
                      }}
                    />
                  </Tooltip>
                ))}
                <input
                  type="color"
                  value={agCorHex}
                  onChange={(e) => setAgCorHex(e.target.value)}
                  title="Escolher outra cor"
                  style={{ width: 32, height: 28, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
              </Stack>
            </Box>

            <TextField
              label="Observações"
              fullWidth
              multiline
              rows={2}
              value={agObs}
              onChange={(e) => setAgObs(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalAgendamento(false)}>Fechar</Button>
          <Button
            variant="contained"
            onClick={handleCriarAgendamento}
            disabled={!agDataHora || !agDataHoraFim || agDuracaoCalculadaMin === null || agDuracaoCalculadaMin <= 0}
          >
            Confirmar Agendamento
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL BLOQUEAR HORÁRIO / DIA INTEIRO */}
      <Dialog open={modalBloqueio} onClose={() => setModalBloqueio(false)} fullWidth maxWidth="xs">
        <DialogTitle>🚫 Bloquear Agenda</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <ToggleButtonGroup
              exclusive
              fullWidth
              color="error"
              value={bloqDiaInteiro ? 'dia' : 'faixa'}
              onChange={(_e, val) => val && setBloqDiaInteiro(val === 'dia')}
            >
              <ToggleButton value="faixa">Faixa Horária (Início → Fim)</ToggleButton>
              <ToggleButton value="dia">Dia Inteiro</ToggleButton>
            </ToggleButtonGroup>

            <TextField
              label="Motivo / Título do Bloqueio"
              placeholder="Ex.: Almoço, Feriado, Compromisso pessoal"
              required
              fullWidth
              value={bloqTitulo}
              onChange={(e) => setBloqTitulo(e.target.value)}
            />

            {profissionaisAtivos.length > 1 && (
              <TextField
                select
                label="Aplicar Bloqueio Para"
                fullWidth
                value={bloqIdProfissional}
                onChange={(e) => setBloqIdProfissional(e.target.value)}
              >
                <MenuItem value="">Toda a Empresa (todos os profissionais)</MenuItem>
                {profissionaisAtivos.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    Somente {p.nome}
                  </MenuItem>
                ))}
              </TextField>
            )}

            <TextField
              label="Data"
              type="date"
              InputLabelProps={{ shrink: true }}
              required
              fullWidth
              value={bloqData}
              onChange={(e) => setBloqData(e.target.value)}
            />

            {!bloqDiaInteiro && (
              <Stack direction="row" spacing={1.5}>
                <TextField
                  label="Hora Início"
                  type="time"
                  InputLabelProps={{ shrink: true }}
                  required
                  fullWidth
                  value={bloqHoraInicio}
                  onChange={(e) => setBloqHoraInicio(e.target.value)}
                />
                <TextField
                  label="Hora Fim"
                  type="time"
                  InputLabelProps={{ shrink: true }}
                  required
                  fullWidth
                  value={bloqHoraFim}
                  onChange={(e) => setBloqHoraFim(e.target.value)}
                />
              </Stack>
            )}

            <Box>
              <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                Cor de destaque do bloqueio no calendário
              </Typography>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                {CORES_BLOQUEIO.map((c) => (
                  <Tooltip title={c.nome} key={c.hex}>
                    <Box
                      onClick={() => setBloqCorHex(c.hex)}
                      sx={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        bgcolor: c.hex,
                        cursor: 'pointer',
                        border: bloqCorHex === c.hex ? '3px solid #0F172A' : '2px solid #FFFFFF',
                        boxShadow: '0 0 0 1px #CBD5E1'
                      }}
                    />
                  </Tooltip>
                ))}
                <input
                  type="color"
                  value={bloqCorHex}
                  onChange={(e) => setBloqCorHex(e.target.value)}
                  title="Escolher outra cor de bloqueio"
                  style={{ width: 32, height: 28, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
              </Stack>
            </Box>

            <TextField
              label="Observações (opcional)"
              fullWidth
              multiline
              rows={2}
              value={bloqObs}
              onChange={(e) => setBloqObs(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalBloqueio(false)}>Fechar</Button>
          <Button variant="contained" color="error" onClick={handleCriarBloqueio} disabled={!bloqData}>
            Confirmar Bloqueio
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL NOVO PACOTE */}
      <Dialog open={modalPacote} onClose={() => setModalPacote(false)} fullWidth maxWidth="sm">
        <DialogTitle>Novo Pacote de Sessões</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              select
              label="Cliente"
              required
              fullWidth
              value={pacIdCliente}
              onChange={(e) => setPacIdCliente(e.target.value)}
            >
              {clientes.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.nome}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Serviço Vinculado (opcional)"
              fullWidth
              value={pacIdServico}
              onChange={(e) => setPacIdServico(e.target.value)}
            >
              <MenuItem value="">Qualquer serviço</MenuItem>
              {servicos.map((s) => (
                <MenuItem key={s.id} value={s.id}>
                  {s.nome}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Título do Pacote (ex.: Pacote 10 Aulas de Tênis)"
              required
              fullWidth
              value={pacTitulo}
              onChange={(e) => setPacTitulo(e.target.value)}
            />
            <TextField
              label="Total de Sessões"
              type="number"
              required
              fullWidth
              value={pacTotalSessoes}
              onChange={(e) => setPacTotalSessoes(e.target.value)}
            />
            <TextField
              label="Valor Total do Pacote (R$)"
              type="number"
              fullWidth
              value={pacValorTotal}
              onChange={(e) => setPacValorTotal(e.target.value)}
            />
            <TextField
              label="Data de Validade (opcional)"
              type="date"
              InputLabelProps={{ shrink: true }}
              fullWidth
              value={pacValidade}
              onChange={(e) => setPacValidade(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalPacote(false)}>Fechar</Button>
          <Button variant="contained" onClick={handleCriarPacote} disabled={!pacIdCliente || !pacTitulo}>
            Salvar Pacote
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL NOVO CLIENTE */}
      <Dialog open={modalCliente} onClose={() => setModalCliente(false)} fullWidth maxWidth="xs">
        <DialogTitle>Cadastrar Cliente</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Nome do Cliente / Aluno / Paciente"
              required
              fullWidth
              value={cliNome}
              onChange={(e) => setCliNome(e.target.value)}
            />
            <TextField
              label="Responsável (opcional — ex.: pai, mãe ou tutor)"
              fullWidth
              value={cliResponsavel}
              onChange={(e) => setCliResponsavel(e.target.value)}
            />
            <TextField
              label="WhatsApp (com DDD)"
              required
              fullWidth
              value={cliWhatsapp}
              onChange={(e) => setCliWhatsapp(e.target.value)}
            />
            <TextField
              label="E-mail (opcional)"
              type="email"
              fullWidth
              value={cliEmail}
              onChange={(e) => setCliEmail(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalCliente(false)}>Fechar</Button>
          <Button variant="contained" onClick={handleCriarCliente} disabled={!cliNome || !cliWhatsapp}>
            Salvar Cliente
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL NOVO PROFISSIONAL (MULTI-AGENDAS PJ) */}
      <Dialog open={modalProfissional} onClose={() => setModalProfissional(false)} fullWidth maxWidth="xs">
        <DialogTitle>Novo Profissional / Agenda</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Nome do Profissional"
              placeholder="Ex.: Dra. Melissa Seno, Prof. Rafael"
              required
              fullWidth
              value={profNome}
              onChange={(e) => setProfNome(e.target.value)}
            />
            <TextField
              label="Especialidade / Função"
              placeholder="Ex.: Fisioterapia, Nutrição, Treinador"
              fullWidth
              value={profEspecialidade}
              onChange={(e) => setProfEspecialidade(e.target.value)}
            />
            <TextField
              label="WhatsApp (opcional)"
              fullWidth
              value={profWhatsapp}
              onChange={(e) => setProfWhatsapp(e.target.value)}
            />
            <Box>
              <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                Cor padrão da agenda deste profissional
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {CORES_AGENDAMENTO.map((c) => (
                  <Tooltip title={c.nome} key={c.hex}>
                    <Box
                      onClick={() => setProfCorHex(c.hex)}
                      sx={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        bgcolor: c.hex,
                        cursor: 'pointer',
                        border: profCorHex === c.hex ? '3px solid #0F172A' : '2px solid #FFFFFF',
                        boxShadow: '0 0 0 1px #CBD5E1'
                      }}
                    />
                  </Tooltip>
                ))}
              </Stack>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModalProfissional(false)}>Fechar</Button>
          <Button variant="contained" onClick={handleCriarProfissional} disabled={!profNome.trim()}>
            Criar Agenda do Profissional
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL REAGENDAR / EDITAR AGENDAMENTO */}
      <Dialog open={Boolean(agEditando)} onClose={() => setAgEditando(null)} fullWidth maxWidth="sm">
        {agEditando && (
          <>
            <DialogTitle>✏️ Reagendar / Editar — {agEditando.cliente?.nome || 'Cliente'}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 1 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <TextField
                    label="Nova Data e Hora Início"
                    type="datetime-local"
                    InputLabelProps={{ shrink: true }}
                    fullWidth
                    value={editInicio}
                    onChange={(e) => {
                      const novoIni = e.target.value;
                      const duracaoAtual =
                        editDuracaoCalculadaMin && editDuracaoCalculadaMin > 0
                          ? editDuracaoCalculadaMin
                          : obterDuracaoPadraoMin(agEditando.idServico || '');
                      setEditInicio(novoIni);
                      if (novoIni) {
                        setEditFim(somarMinutosIsoLocal(novoIni, duracaoAtual));
                      }
                    }}
                  />
                  <TextField
                    label="Nova Data e Hora Fim"
                    type="datetime-local"
                    InputLabelProps={{ shrink: true }}
                    inputProps={{ min: editInicio || undefined }}
                    fullWidth
                    value={editFim}
                    error={Boolean(editInicio && editFim && (editDuracaoCalculadaMin ?? 0) <= 0)}
                    helperText={
                      editInicio && editFim && (editDuracaoCalculadaMin ?? 0) <= 0
                        ? 'Horário final deve ser maior que o início.'
                        : undefined
                    }
                    onChange={(e) => setEditFim(e.target.value)}
                  />
                </Stack>

                <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap alignItems="center">
                  <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ mr: 0.5 }}>
                    Duração:
                  </Typography>
                  {DURACOES_RAPIDAS_MIN.map((min) => (
                    <Chip
                      key={min}
                      size="small"
                      label={formatarDuracaoMinutos(min)}
                      color={editDuracaoCalculadaMin === min ? 'primary' : 'default'}
                      variant={editDuracaoCalculadaMin === min ? 'filled' : 'outlined'}
                      onClick={() => editInicio && setEditFim(somarMinutosIsoLocal(editInicio, min))}
                    />
                  ))}
                </Stack>

                <ToggleButtonGroup
                  exclusive
                  fullWidth
                  size="small"
                  color="secondary"
                  value={editFormato}
                  onChange={(_e, val) => val && setEditFormato(val)}
                >
                  <ToggleButton value="presencial">🏢 Presencial</ToggleButton>
                  <ToggleButton value="online">💻 Online</ToggleButton>
                </ToggleButtonGroup>

                {editFormato === 'online' && (
                  <Stack spacing={1.5}>
                    <TextField
                      select
                      label="Comunicador Online"
                      fullWidth
                      value={editComunicador}
                      onChange={(e) => setEditComunicador(e.target.value)}
                    >
                      {COMUNICADORES_ONLINE.map((c) => (
                        <MenuItem key={c.valor} value={c.valor}>
                          {c.label}
                        </MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      label="Link da Sala Online"
                      fullWidth
                      value={editLink}
                      onChange={(e) => {
                        const url = e.target.value;
                        setEditLink(url);
                        const det = detectarComunicadorPorUrl(url);
                        if (det) setEditComunicador(det);
                      }}
                    />
                  </Stack>
                )}

                {agEditando.tipoAtendimento === 'individual' && (
                  <TextField
                    label="Valor do Atendimento (R$)"
                    type="number"
                    fullWidth
                    inputProps={{ min: 0, step: 0.01 }}
                    value={editValor}
                    onChange={(e) => setEditValor(e.target.value)}
                  />
                )}

                <TextField
                  label="Observações"
                  fullWidth
                  multiline
                  rows={2}
                  value={editObs}
                  onChange={(e) => setEditObs(e.target.value)}
                />
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setAgEditando(null)}>Cancelar</Button>
              <Button
                variant="contained"
                disabled={
                  editSalvando ||
                  !editInicio ||
                  !editFim ||
                  editDuracaoCalculadaMin === null ||
                  editDuracaoCalculadaMin <= 0
                }
                onClick={handleSalvarEdicaoAgendamento}
              >
                {editSalvando ? 'Salvando...' : 'Salvar Novo Horário'}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* MODAL NOVO / EDITAR SERVIÇO */}
      <Dialog
        open={modalServico}
        onClose={() => {
          setModalServico(false);
          setSrvEditandoId(null);
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>{srvEditandoId ? 'Editar Serviço' : 'Novo Serviço'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Nome do Serviço" required fullWidth value={srvNome} onChange={(e) => setSrvNome(e.target.value)} />
            <TextField
              label="Duração (minutos)"
              type="number"
              fullWidth
              inputProps={{ min: 5, step: 5 }}
              value={srvDuracao}
              onChange={(e) => setSrvDuracao(e.target.value)}
            />
            <TextField
              label="Valor Individual (R$)"
              type="number"
              fullWidth
              inputProps={{ min: 0, step: 0.01 }}
              value={srvValor}
              onChange={(e) => setSrvValor(e.target.value)}
            />
            <TextField
              select
              label="Formato do Atendimento"
              fullWidth
              value={srvFormatoPadrao}
              onChange={(e) => setSrvFormatoPadrao(e.target.value as 'presencial' | 'online' | 'ambos')}
            >
              <MenuItem value="presencial">🏢 Presencial</MenuItem>
              <MenuItem value="online">💻 Online</MenuItem>
              <MenuItem value="ambos">🏢/💻 Presencial ou Online (cliente escolhe)</MenuItem>
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setModalServico(false);
              setSrvEditandoId(null);
            }}
          >
            Fechar
          </Button>
          <Button variant="contained" onClick={handleSalvarServico} disabled={!srvNome.trim()}>
            {srvEditandoId ? 'Salvar Alterações' : 'Salvar Serviço'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};
