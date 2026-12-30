import { apiFetch } from '../config/apiConfig';
import { OfflineSyncService } from './offlineSyncService';

export interface HorarioDiaConfig {
  ativo: boolean;
  inicio: string;
  fim: string;
}

export interface ProprietarioConfig {
  id: string;
  tipoPessoa: 'PF' | 'PJ';
  documento: string | null;
  nomeNegocio: string;
  categoria: string | null;
  slugPublico: string;
  whatsapp: string;
  endereco: string | null;
  duracaoPadraoMin: number;
  valorAtendimentoPadrao?: string | number;
  intervaloEntreSessoesMin: number;
  antecedenciaCancelamentoHoras: number;
  horarioFuncionamento?: Record<string, HorarioDiaConfig>;
  permitirAgendamentoPublico: boolean;
  sobreTitulo?: string | null;
  sobreBio?: string | null;
  sobreEspecialidades?: string | null;
  sobreFotoUrl?: string | null;
  sobreInstagram?: string | null;
  sobreSite?: string | null;
  linkReuniaoPadrao?: string | null;
  tipoComunicadorPadrao?: string | null;
  whatsappModoEnvio?: 'manual' | 'oficial_meta';
  whatsappEnvioAutomaticoLembrete?: boolean;
  whatsappAntecedenciaLembreteHoras?: number;
  calendarioIcalAtivo?: boolean;
  calendarioIcalToken?: string | null;
  calendarioIcalIncluirBloqueios?: boolean;
}

export interface StatusWhatsappInfo {
  oficialConfiguradoNoServidor: boolean;
  modoAtual: 'manual' | 'oficial_meta';
  envioAutomaticoAtivo: boolean;
  antecedenciaLembreteHoras: number;
  cotaMensalOficial: number;
  usadosNoMesOficial: number;
  restantesOficial: number;
  templatePadrao: string;
}

export interface ServicoItem {
  id: string;
  nome: string;
  descricao: string | null;
  duracaoMin: number;
  valorIndividual: string;
  corHex: string;
  formatoPadrao?: 'presencial' | 'online' | 'ambos';
  ativo: boolean;
}

export interface ClienteItem {
  id: string;
  nome: string;
  responsavel?: string | null;
  whatsapp: string;
  email: string | null;
  observacoes: string | null;
}

export interface PacoteItem {
  id: string;
  idCliente: string;
  idServico: string | null;
  titulo: string;
  totalSessoes: number;
  sessoesUtilizadas: number;
  sessoesRestantes: number;
  valorTotal: string;
  pago: boolean;
  status: 'ativo' | 'concluido' | 'expirado' | 'cancelado';
  dataValidade: string | null;
  cliente?: ClienteItem;
  servico?: ServicoItem | null;
}

export interface ProfissionalItem {
  id: string;
  nome: string;
  especialidade: string | null;
  corHex: string;
  whatsapp: string | null;
  bio: string | null;
  padrao: boolean;
  ativo: boolean;
}

export interface CapacidadeProfissionais {
  tipoPessoa: 'PF' | 'PJ';
  ativos: number;
  limiteProfissionais: number;
  vagasDisponiveis: number;
}

export interface AgendamentoItem {
  id: string;
  idProfissional?: string | null;
  idCliente: string;
  idServico: string | null;
  idPacoteCliente: string | null;
  idAgendamentoOrigem?: string | null;
  tipoAtendimento: 'individual' | 'pacote' | 'retorno';
  formatoAtendimento?: 'presencial' | 'online';
  tipoComunicador?: string | null;
  linkReuniao?: string | null;
  dataHoraInicio: string;
  dataHoraFim: string;
  status: 'confirmado' | 'concluido' | 'cancelado_cliente' | 'cancelado_proprietario' | 'falta';
  tokenPublico: string;
  valorCobrado: string;
  pago: boolean;
  corHex: string | null;
  grupoRecorrenciaId?: string | null;
  regraRecorrencia?: string | null;
  recorrenciaIndice?: number | null;
  recorrenciaTotal?: number | null;
  lembreteEnviadoEm: string | null;
  confirmadoClienteEm?: string | null;
  observacoes: string | null;
  cliente?: ClienteItem;
  servico?: ServicoItem | null;
  pacote?: PacoteItem | null;
  profissional?: ProfissionalItem | null;
}

export interface BloqueioAgendaItem {
  id: string;
  idProfissional?: string | null;
  titulo: string;
  diaInteiro: boolean;
  dataHoraInicio: string;
  dataHoraFim: string;
  corHex: string;
  observacoes: string | null;
}

export interface ListaEsperaItem {
  id: string;
  idProfissional: string | null;
  idCliente: string | null;
  idServico: string | null;
  nomeCliente: string;
  responsavel: string | null;
  whatsapp: string;
  diasPreferencia: string[];
  periodoPreferencia: 'manha' | 'tarde' | 'noite' | 'qualquer';
  horarioPreferenciaInicio: string | null;
  horarioPreferenciaFim: string | null;
  dataDesejada: string | null;
  formatoPreferencia: 'presencial' | 'online' | 'qualquer';
  status: 'aguardando' | 'contatado' | 'agendado' | 'desistiu';
  prioridade: number;
  observacoes: string | null;
  contatadoEm: string | null;
  createdAt: string;
  profissional?: ProfissionalItem | null;
  servico?: ServicoItem | null;
}

export interface DashboardResumo {
  agendamentosHoje: number;
  totalClientes: number;
  totalServicosAtivos: number;
  pacotesAtivos: number;
  pacotesAcabando: number;
  receitaAvulsaMes: number;
  receitaPacotesAtivos: number;
}

export interface RelatorioMensalData {
  mesReferencia: string;
  nomeNegocio: string;
  tipoPessoa: 'PF' | 'PJ';
  documento: string | null;
  resumoFinanceiro: {
    valorEstimadoEsperadoMes: number;
    valorRealizado: number;
    valorARealizar: number;
    valorPerdidoCancelados: number;
    potencialRenovacaoPacotes: number;
    ticketMedio: number;
  };
  resumoOperacional: {
    totalAgendamentosMes: number;
    totalAtivos: number;
    qtdConcluidos: number;
    qtdConfirmados: number;
    qtdCancelados: number;
    qtdFaltas: number;
    qtdRecorrentes: number;
    qtdIndividuaisAtivos: number;
    qtdPacotesAtivosSessoes: number;
    qtdRetornosAtivos?: number;
    taxaComparecimento: number;
  };
  porServico: Array<{
    nome: string;
    sessoesAtivas: number;
    concluidos: number;
    valorRealizado: number;
    valorEsperado: number;
  }>;
  porProfissional?: Array<{
    idProfissional: string;
    nome: string;
    sessoesAtivas: number;
    concluidos: number;
    valorRealizado: number;
    valorEsperado: number;
  }>;
  porCliente: Array<{
    idCliente: string;
    nome: string;
    responsavel: string | null;
    sessoesAtivas: number;
    modalidades: string[];
    valorRealizado: number;
    valorEsperado: number;
  }>;
  pacotesParaRenovar: Array<{
    id: string;
    titulo: string;
    cliente: string;
    responsavel: string | null;
    sessoesRestantes: number;
    totalSessoes: number;
    valorRenovacaoEstimado: number;
  }>;
}

export class AgendaService {
  public static async carregarTudo(userId: string): Promise<{
    config: ProprietarioConfig | null;
    profissionais: ProfissionalItem[];
    capacidadeProfissionais: CapacidadeProfissionais | null;
    servicos: ServicoItem[];
    clientes: ClienteItem[];
    pacotes: PacoteItem[];
    agendamentos: AgendamentoItem[];
    bloqueios: BloqueioAgendaItem[];
    listaEspera: ListaEsperaItem[];
    resumo: DashboardResumo | null;
    origem: 'online' | 'offline';
  }> {
    try {
      const [cfgRes, profRes, srvRes, cliRes, pacRes, agRes, bloqRes, esperaRes, resResumo] =
        await Promise.all([
          apiFetch<{ proprietario: ProprietarioConfig }>('/api/proprietario/configuracao'),
          apiFetch<{ profissionais: ProfissionalItem[]; capacidade: CapacidadeProfissionais }>('/api/profissionais'),
          apiFetch<{ servicos: ServicoItem[] }>('/api/servicos'),
          apiFetch<{ clientes: ClienteItem[] }>('/api/clientes'),
          apiFetch<{ pacotes: PacoteItem[] }>('/api/pacotes'),
          apiFetch<{ agendamentos: AgendamentoItem[] }>('/api/agendamentos'),
          apiFetch<{ bloqueios: BloqueioAgendaItem[] }>('/api/bloqueios'),
          apiFetch<{ listaEspera: ListaEsperaItem[] }>('/api/lista-espera'),
          apiFetch<{ resumo: DashboardResumo }>('/api/dashboard/resumo')
        ]);

      const snapshot = {
        config: cfgRes.proprietario,
        profissionais: profRes.profissionais || [],
        capacidadeProfissionais: profRes.capacidade || null,
        servicos: srvRes.servicos || [],
        clientes: cliRes.clientes || [],
        pacotes: pacRes.pacotes || [],
        agendamentos: agRes.agendamentos || [],
        bloqueios: bloqRes.bloqueios || [],
        listaEspera: esperaRes.listaEspera || [],
        resumo: resResumo.resumo || null
      };

      await OfflineSyncService.salvarCacheLocal(userId, 'snapshot_painel', snapshot);
      return { ...snapshot, origem: 'online' };
    } catch (err: any) {
      if (err?.status === 402 || err?.status === 401) {
        throw err;
      }
      const cached = await OfflineSyncService.lerCacheLocal<{
        config: ProprietarioConfig | null;
        profissionais?: ProfissionalItem[];
        capacidadeProfissionais?: CapacidadeProfissionais | null;
        servicos: ServicoItem[];
        clientes: ClienteItem[];
        pacotes: PacoteItem[];
        agendamentos: AgendamentoItem[];
        bloqueios?: BloqueioAgendaItem[];
        listaEspera?: ListaEsperaItem[];
        resumo: DashboardResumo | null;
      }>(userId, 'snapshot_painel');

      if (cached) {
        return {
          ...cached,
          profissionais: cached.profissionais || [],
          capacidadeProfissionais: cached.capacidadeProfissionais || null,
          bloqueios: cached.bloqueios || [],
          listaEspera: cached.listaEspera || [],
          origem: 'offline'
        };
      }
      throw err;
    }
  }

  public static async criarProfissional(payload: {
    nome: string;
    especialidade?: string;
    corHex?: string;
    whatsapp?: string;
    bio?: string;
  }): Promise<ProfissionalItem> {
    const res = await apiFetch<{ profissional: ProfissionalItem }>('/api/profissionais', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.profissional;
  }

  public static async atualizarProfissional(
    id: string,
    payload: Partial<ProfissionalItem>
  ): Promise<ProfissionalItem> {
    const res = await apiFetch<{ profissional: ProfissionalItem }>(`/api/profissionais/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return res.profissional;
  }

  public static async criarServico(payload: {
    nome: string;
    descricao?: string;
    duracaoMin: number;
    valorIndividual: number;
    formatoPadrao?: 'presencial' | 'online' | 'ambos';
  }): Promise<ServicoItem> {
    const res = await apiFetch<{ servico: ServicoItem }>('/api/servicos', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.servico;
  }

  public static async atualizarServico(
    id: string,
    payload: {
      nome?: string;
      descricao?: string | null;
      duracaoMin?: number;
      valorIndividual?: number;
      formatoPadrao?: 'presencial' | 'online' | 'ambos';
      ativo?: boolean;
    }
  ): Promise<ServicoItem> {
    const res = await apiFetch<{ servico: ServicoItem }>(`/api/servicos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return res.servico;
  }

  public static async criarCliente(payload: {
    nome: string;
    responsavel?: string;
    whatsapp: string;
    email?: string;
    observacoes?: string;
  }): Promise<ClienteItem> {
    const res = await apiFetch<{ cliente: ClienteItem }>('/api/clientes', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.cliente;
  }

  public static async criarPacote(payload: {
    idCliente: string;
    idServico?: string;
    titulo: string;
    totalSessoes: number;
    valorTotal: number;
    pago: boolean;
    dataValidade?: string;
  }): Promise<PacoteItem> {
    const res = await apiFetch<{ pacote: PacoteItem }>('/api/pacotes', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.pacote;
  }

  public static async criarAgendamento(
    userId: string,
    payload: {
      idCliente?: string;
      nomeCliente?: string;
      responsavelCliente?: string;
      whatsappCliente?: string;
      idServico?: string;
      idProfissional?: string;
      tipoAtendimento: 'individual' | 'pacote' | 'retorno';
      formatoAtendimento?: 'presencial' | 'online';
      tipoComunicador?: string;
      linkReuniao?: string;
      idPacoteCliente?: string;
      idAgendamentoOrigem?: string;
      dataHoraInicio: string;
      dataHoraFim?: string;
      duracaoMin?: number;
      valorCobrado?: number;
      pago?: boolean;
      corHex?: string;
      observacoes?: string;
      repetir?: {
        ativo: boolean;
        tipo: 'semanal' | 'quinzenal' | 'dias_semana' | 'mensal';
        diasSemana?: number[];
        quantidade?: number;
      };
    }
  ): Promise<{
    agendamento: AgendamentoItem;
    totalCriados?: number;
    pulados?: Array<{ data: string; motivo: string }>;
    whatsapp?: { url: string };
  }> {
    if (!navigator.onLine) {
      const tempId = `offline-${Date.now()}`;
      await OfflineSyncService.enfileirarMutacao(userId, 'agendamento', tempId, payload, 'upsert');
      throw new Error(
        'Você está offline: o agendamento foi salvo na fila local e será sincronizado automaticamente ao voltar a internet.'
      );
    }

    return apiFetch<{ sucesso: boolean; agendamento: AgendamentoItem; whatsapp?: { url: string } }>(
      '/api/agendamentos',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      }
    );
  }

  public static async reagendarAgendamento(
    id: string,
    payload: {
      dataHoraInicio?: string;
      dataHoraFim?: string;
      idProfissional?: string | null;
      formatoAtendimento?: 'presencial' | 'online';
      tipoComunicador?: string | null;
      linkReuniao?: string | null;
      valorCobrado?: number;
      corHex?: string;
      observacoes?: string | null;
    }
  ): Promise<AgendamentoItem> {
    const res = await apiFetch<{ agendamento: AgendamentoItem }>(`/api/agendamentos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return res.agendamento;
  }

  public static async atualizarStatusAgendamento(
    id: string,
    payload: {
      status?: string;
      motivoCancelamento?: string;
      corHex?: string;
      tipoComunicador?: string | null;
      linkReuniao?: string | null;
      estornarCreditoPacote?: boolean;
    }
  ): Promise<{
    agendamento: AgendamentoItem;
    sugestoesListaEspera?: Array<{ id: string; nomeCliente: string; whatsapp: string }>;
  }> {
    return apiFetch<{
      agendamento: AgendamentoItem;
      sugestoesListaEspera?: Array<{ id: string; nomeCliente: string; whatsapp: string }>;
    }>(`/api/agendamentos/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  }

  public static async criarListaEspera(payload: {
    idProfissional?: string;
    idCliente?: string;
    idServico?: string;
    nomeCliente?: string;
    responsavel?: string;
    whatsapp?: string;
    diasPreferencia: string[];
    periodoPreferencia: 'manha' | 'tarde' | 'noite' | 'qualquer';
    horarioPreferenciaInicio?: string;
    horarioPreferenciaFim?: string;
    dataDesejada?: string;
    formatoPreferencia?: 'presencial' | 'online' | 'qualquer';
    observacoes?: string;
  }): Promise<ListaEsperaItem> {
    const res = await apiFetch<{ item: ListaEsperaItem }>('/api/lista-espera', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.item;
  }

  public static async atualizarListaEspera(
    id: string,
    payload: { status?: string; prioridade?: number; observacoes?: string }
  ): Promise<ListaEsperaItem> {
    const res = await apiFetch<{ item: ListaEsperaItem }>(`/api/lista-espera/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
    return res.item;
  }

  public static async removerListaEspera(id: string): Promise<void> {
    await apiFetch(`/api/lista-espera/${id}`, { method: 'DELETE' });
  }

  public static async criarBloqueio(payload: {
    titulo: string;
    idProfissional?: string | null;
    diaInteiro: boolean;
    data: string;
    horaInicio?: string;
    horaFim?: string;
    corHex: string;
    observacoes?: string;
  }): Promise<BloqueioAgendaItem> {
    const res = await apiFetch<{ bloqueio: BloqueioAgendaItem }>('/api/bloqueios', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.bloqueio;
  }

  public static async removerBloqueio(id: string): Promise<void> {
    await apiFetch(`/api/bloqueios/${id}`, { method: 'DELETE' });
  }

  public static async cancelarSerieRecorrente(grupoId: string): Promise<{ cancelados: number; mensagem: string }> {
    return apiFetch<{ sucesso: boolean; cancelados: number; mensagem: string }>(
      `/api/agendamentos/recorrencia/${encodeURIComponent(grupoId)}`,
      { method: 'DELETE' }
    );
  }

  public static async obterRelatorioMensal(
    mes: string,
    idProfissional?: string
  ): Promise<RelatorioMensalData> {
    const queryProf = idProfissional ? `&idProfissional=${encodeURIComponent(idProfissional)}` : '';
    const res = await apiFetch<{ sucesso: boolean; relatorio: RelatorioMensalData }>(
      `/api/dashboard/relatorio-mensal?mes=${encodeURIComponent(mes)}${queryProf}`
    );
    return res.relatorio;
  }

  public static async registrarWhatsappEnviado(
    id: string,
    tipo: 'confirmacao' | 'lembrete' | 'cancelamento' = 'lembrete',
    canal?: 'manual' | 'oficial_meta'
  ): Promise<{
    modoExecutado?: 'manual' | 'oficial_meta';
    metaMessageId?: string | null;
    whatsapp: { url: string; mensagem: string };
  }> {
    const canalQuery = canal ? `&canal=${encodeURIComponent(canal)}` : '';
    return apiFetch<{
      sucesso: boolean;
      modoExecutado?: 'manual' | 'oficial_meta';
      metaMessageId?: string | null;
      whatsapp: { url: string; mensagem: string };
    }>(`/api/agendamentos/${id}/whatsapp?tipo=${tipo}${canalQuery}`, { method: 'POST' });
  }

  public static async obterStatusWhatsapp(): Promise<StatusWhatsappInfo | null> {
    try {
      const res = await apiFetch<{ sucesso: boolean; whatsapp: StatusWhatsappInfo }>('/api/whatsapp/status');
      return res.whatsapp || null;
    } catch {
      return null;
    }
  }

  public static async atualizarConfiguracao(payload: Partial<ProprietarioConfig>): Promise<ProprietarioConfig> {
    const res = await apiFetch<{ proprietario: ProprietarioConfig }>('/api/proprietario/configuracao', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return res.proprietario;
  }

  public static async regenerarTokenCalendarioIcal(): Promise<ProprietarioConfig> {
    const res = await apiFetch<{ proprietario: ProprietarioConfig }>(
      '/api/proprietario/calendario-ical/regenerar-token',
      { method: 'POST' }
    );
    return res.proprietario;
  }
}
