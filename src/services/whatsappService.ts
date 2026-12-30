import { PUBLIC_DOMAIN } from '../config/apiConfig';

export const COMUNICADORES_ONLINE = [
  { valor: 'google_meet', label: 'Google Meet' },
  { valor: 'microsoft_teams', label: 'Microsoft Teams' },
  { valor: 'zoom', label: 'Zoom' },
  { valor: 'whatsapp_video', label: 'WhatsApp Vídeo' },
  { valor: 'outro', label: 'Outro' }
];

export function labelComunicadorOnline(tipo?: string | null): string {
  if (!tipo) return 'Online';
  const found = COMUNICADORES_ONLINE.find((c) => c.valor === tipo);
  return found ? found.label : tipo;
}

export function detectarComunicadorPorUrl(url: string): string | null {
  const lower = (url || '').toLowerCase();
  if (lower.includes('meet.google.com')) return 'google_meet';
  if (lower.includes('teams.microsoft.com') || lower.includes('teams.live.com')) return 'microsoft_teams';
  if (lower.includes('zoom.us')) return 'zoom';
  if (lower.includes('wa.me') || lower.includes('whatsapp.com')) return 'whatsapp_video';
  return null;
}

export interface WhatsappManualPayload {
  nomeCliente: string;
  responsavelCliente?: string | null;
  telefoneCliente: string;
  nomeNegocio: string;
  slugPublico?: string | null;
  nomeProfissional?: string | null;
  nomeServico: string;
  dataHoraInicio: string | Date;
  tokenPublico: string;
  tipoAtendimento: 'individual' | 'pacote' | 'retorno';
  formatoAtendimento?: 'presencial' | 'online';
  tipoComunicador?: string | null;
  linkReuniao?: string | null;
  pacoteInfo?: {
    titulo: string;
    sessoesUtilizadas: number;
    totalSessoes: number;
  } | null;
  endereco?: string | null;
  tipoMensagem?: 'confirmacao' | 'lembrete' | 'cancelamento';
}

export function normalizarTelefoneWhatsapp(telefone: string): string {
  const digitos = (telefone || '').replace(/\D/g, '');
  if (!digitos) return '';
  if (digitos.length === 10 || digitos.length === 11) {
    return `55${digitos}`;
  }
  return digitos;
}

export function montarLinkWhatsappManual(params: WhatsappManualPayload): {
  url: string;
  mensagem: string;
  linkDesmarcar: string;
} {
  const origin = window.location.origin;
  const linkDesmarcar = params.slugPublico
    ? `${origin}/confirmacao/${encodeURIComponent(params.slugPublico)}/${params.tokenPublico}`
    : `${origin}/r/${params.tokenPublico}`;
  const dataObj = params.dataHoraInicio instanceof Date ? params.dataHoraInicio : new Date(params.dataHoraInicio);

  const dataFormatada = dataObj.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  const horaFormatada = dataObj.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const linhas: string[] = [];
  const destinatario = params.responsavelCliente?.trim();

  if (params.tipoMensagem === 'cancelamento') {
    linhas.push(`Olá, ${destinatario || params.nomeCliente}!`);
    linhas.push(
      destinatario
        ? `Informamos que o horário de *${params.nomeCliente}* com *${params.nomeNegocio}* em ${dataFormatada} às ${horaFormatada} foi cancelado.`
        : `Informamos que seu horário com *${params.nomeNegocio}* em ${dataFormatada} às ${horaFormatada} foi cancelado.`
    );
  } else if (params.tipoMensagem === 'confirmacao') {
    linhas.push(
      destinatario
        ? `✅ Olá, ${destinatario}! O horário de *${params.nomeCliente}* está confirmado com *${params.nomeNegocio}*:`
        : `✅ Olá, ${params.nomeCliente}! Seu horário está confirmado com *${params.nomeNegocio}*:`
    );
  } else {
    linhas.push(
      destinatario
        ? `🗓️ Olá, ${destinatario}! Lembrete do horário de *${params.nomeCliente}* com *${params.nomeNegocio}*:`
        : `🗓️ Olá, ${params.nomeCliente}! Lembrete do seu horário com *${params.nomeNegocio}*:`
    );
  }

  linhas.push(`📌 Serviço: ${params.nomeServico}`);
  if (params.nomeProfissional && params.nomeProfissional !== params.nomeNegocio) {
    linhas.push(`👤 Profissional: ${params.nomeProfissional}`);
  }
  linhas.push(`📅 Data: ${dataFormatada} às ${horaFormatada}`);

  if (params.tipoAtendimento === 'pacote' && params.pacoteInfo) {
    const restantes = Math.max(0, params.pacoteInfo.totalSessoes - params.pacoteInfo.sessoesUtilizadas);
    linhas.push(
      `🎟️ Pacote: ${params.pacoteInfo.titulo} (${params.pacoteInfo.sessoesUtilizadas}/${params.pacoteInfo.totalSessoes} usadas · ${restantes} restantes)`
    );
  } else if (params.tipoAtendimento === 'retorno') {
    linhas.push('🔄 Modalidade: Retorno (custo já incluso)');
  } else {
    linhas.push('💳 Modalidade: Atendimento individual');
  }

  if (params.formatoAtendimento === 'online') {
    const labelCom = params.tipoComunicador ? labelComunicadorOnline(params.tipoComunicador) : null;
    linhas.push(
      labelCom ? `💻 Formato: Atendimento Online (${labelCom})` : '💻 Formato: Atendimento Online'
    );
    if (params.linkReuniao) {
      linhas.push(`🎥 Link da sala: ${params.linkReuniao}`);
    }
  } else {
    linhas.push('🏢 Formato: Atendimento Presencial');
    if (params.endereco) {
      linhas.push(`📍 Local: ${params.endereco}`);
    }
  }

  if (params.tipoMensagem !== 'cancelamento') {
    linhas.push('');
    linhas.push(`🔗 Confirmar presença ou desmarcar: ${linkDesmarcar}`);
  }

  // Assinatura viral orgânica PLG
  linhas.push('');
  linhas.push(`✨ Agendamento organizado com *Nesse Horário* — https://${PUBLIC_DOMAIN}`);

  const mensagem = linhas.join('\n');
  const numero = normalizarTelefoneWhatsapp(params.telefoneCliente);
  const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;

  return { url, mensagem, linkDesmarcar };
}

export function montarLinkWhatsappListaEspera(params: {
  nomeCliente: string;
  responsavelCliente?: string | null;
  telefoneCliente: string;
  nomeNegocio: string;
  nomeProfissional?: string | null;
  slugPublico?: string | null;
  preferenciaResumo?: string;
}): { url: string; mensagem: string } {
  const destinatario = params.responsavelCliente?.trim();
  const origin = window.location.origin;
  const linkAgenda = params.slugPublico ? `${origin}/agendar/${params.slugPublico}` : `https://${PUBLIC_DOMAIN}`;

  const linhas: string[] = [
    destinatario
      ? `🎉 Olá, ${destinatario}! Surgiu uma vaga para *${params.nomeCliente}* em *${params.nomeNegocio}*!`
      : `🎉 Olá, ${params.nomeCliente}! Surgiu uma vaga na agenda de *${params.nomeNegocio}*!`
  ];

  if (params.nomeProfissional && params.nomeProfissional !== params.nomeNegocio) {
    linhas.push(`👤 Profissional: ${params.nomeProfissional}`);
  }
  if (params.preferenciaResumo) {
    linhas.push(`🕒 Compatível com sua preferência: ${params.preferenciaResumo}`);
  }
  linhas.push('Gostaria que eu reservasse este horário para você?');
  linhas.push(`🔗 Ver horários: ${linkAgenda}`);
  linhas.push('');
  linhas.push(`✨ Lista de espera organizada com *Nesse Horário* — https://${PUBLIC_DOMAIN}`);

  const mensagem = linhas.join('\n');
  const numero = normalizarTelefoneWhatsapp(params.telefoneCliente);
  return { url: `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`, mensagem };
}
