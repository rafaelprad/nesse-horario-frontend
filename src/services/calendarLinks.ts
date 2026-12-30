import { API_BASE_URL } from '../config/apiConfig';

export interface EventoCalendarioInput {
  titulo: string;
  dataHoraInicio: string;
  dataHoraFim: string;
  local?: string | null;
  descricao?: string | null;
}

function formatarUtcBasico(iso: string): string {
  const d = new Date(iso);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${day}T${hh}${mm}${ss}Z`;
}

function escaparIcs(texto: string): string {
  return texto
    .replace(/\\/g, '\\\\')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function montarUrlFeedIcal(token: string, idProfissional?: string): {
  httpsUrl: string;
  webcalUrl: string;
  googleSubscribeUrl: string;
  outlookPessoalSubscribeUrl: string;
  outlookTeamsCorpSubscribeUrl: string;
} {
  const base = API_BASE_URL.replace(/\/+$/, '');
  const query = idProfissional ? `?profissional=${encodeURIComponent(idProfissional)}` : '';
  const httpsUrl = `${base}/api/publico/ical/${encodeURIComponent(token)}.ics${query}`;
  const webcalUrl = httpsUrl.replace(/^https?:\/\//i, 'webcal://');
  const googleSubscribeUrl = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl)}`;
  const outlookPessoalSubscribeUrl = `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(httpsUrl)}&name=${encodeURIComponent('Nesse Horário')}`;
  const outlookTeamsCorpSubscribeUrl = `https://outlook.office.com/calendar/0/addfromweb?url=${encodeURIComponent(httpsUrl)}&name=${encodeURIComponent('Nesse Horário')}`;

  return {
    httpsUrl,
    webcalUrl,
    googleSubscribeUrl,
    outlookPessoalSubscribeUrl,
    outlookTeamsCorpSubscribeUrl
  };
}

export function gerarLinkGoogleCalendarEvento(ev: EventoCalendarioInput): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.titulo,
    dates: `${formatarUtcBasico(ev.dataHoraInicio)}/${formatarUtcBasico(ev.dataHoraFim)}`
  });
  if (ev.local) params.set('location', ev.local);
  if (ev.descricao) params.set('details', ev.descricao);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function gerarLinkOutlookTeamsEvento(ev: EventoCalendarioInput, corporativo = false): string {
  const base = corporativo
    ? 'https://outlook.office.com/calendar/0/deeplink/compose'
    : 'https://outlook.live.com/calendar/0/deeplink/compose';
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: ev.titulo,
    startdt: new Date(ev.dataHoraInicio).toISOString(),
    enddt: new Date(ev.dataHoraFim).toISOString()
  });
  if (ev.local) params.set('location', ev.local);
  if (ev.descricao) params.set('body', ev.descricao);
  return `${base}?${params.toString()}`;
}

export function baixarArquivoIcsEvento(ev: EventoCalendarioInput, nomeArquivo = 'agendamento-nesse-horario.ics'): void {
  const agora = formatarUtcBasico(new Date().toISOString());
  const uid = `evento-${Date.now()}@nessehorario.com.br`;
  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nesse Horario//Agenda Online//PT-BR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${agora}`,
    `DTSTART:${formatarUtcBasico(ev.dataHoraInicio)}`,
    `DTEND:${formatarUtcBasico(ev.dataHoraFim)}`,
    `SUMMARY:${escaparIcs(ev.titulo)}`,
    ...(ev.local ? [`LOCATION:${escaparIcs(ev.local)}`] : []),
    ...(ev.descricao ? [`DESCRIPTION:${escaparIcs(ev.descricao)}`] : []),
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escaparIcs(`Lembrete: ${ev.titulo}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([`${linhas}\r\n`], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
