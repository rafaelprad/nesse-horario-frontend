import { buildApiUrl } from '../config/apiConfig';

const VISITOR_STORAGE_KEY = 'nh_audit_visitor_id';
const SESSION_STORAGE_KEY = 'nh_audit_session_id';
const UTM_SESSION_KEY = 'nh_audit_utm_session';
const IGNORE_SELF_KEY = 'nh_audit_ignore_self';
const LGPD_CONSENT_KEY = 'nh_lgpd_consent';

export function obterPreferenciaConsentimentoLgpd(): 'all' | 'essential' | null {
  try {
    const v = localStorage.getItem(LGPD_CONSENT_KEY);
    if (v === 'all' || v === 'essential') return v;
    return null;
  } catch {
    return null;
  }
}

export function definirPreferenciaConsentimentoLgpd(preferencia: 'all' | 'essential'): void {
  try {
    localStorage.setItem(LGPD_CONSENT_KEY, preferencia);
  } catch {
    // ignora storage bloqueado
  }
}

export function obterVisitanteIdAtual(): string | null {
  try {
    return localStorage.getItem(VISITOR_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function isNavegadorIgnoradoAuditoria(): boolean {
  try {
    return localStorage.getItem(IGNORE_SELF_KEY) === '1';
  } catch {
    return false;
  }
}

export function definirNavegadorIgnoradoAuditoria(ignorar: boolean): void {
  try {
    if (ignorar) {
      localStorage.setItem(IGNORE_SELF_KEY, '1');
    } else {
      localStorage.removeItem(IGNORE_SELF_KEY);
    }
  } catch {
    // ignora storage bloqueado
  }
}

interface UtmDados {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  referrer?: string;
}

let ultimoEnvio: { chave: string; timestamp: number } | null = null;

function gerarIdSeguro(): string {
  try {
    if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
      return window.crypto.randomUUID().replace(/-/g, '');
    }
  } catch {
    // fallback abaixo
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`;
}

function obterVisitanteId(): string {
  try {
    const existente = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existente && existente.length >= 8) return existente;
    const novo = gerarIdSeguro();
    localStorage.setItem(VISITOR_STORAGE_KEY, novo);
    return novo;
  } catch {
    return gerarIdSeguro();
  }
}

function obterSessaoId(): string {
  try {
    const existente = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existente && existente.length >= 8) return existente;
    const novo = gerarIdSeguro();
    sessionStorage.setItem(SESSION_STORAGE_KEY, novo);
    return novo;
  } catch {
    return gerarIdSeguro();
  }
}

function resolverAtribuicaoUtm(search: string): UtmDados {
  const params = new URLSearchParams(search || '');
  const utmSource = params.get('utm_source')?.trim() || undefined;
  const utmMedium = params.get('utm_medium')?.trim() || undefined;
  const utmCampaign = params.get('utm_campaign')?.trim() || undefined;
  const utmContent = params.get('utm_content')?.trim() || undefined;
  const referrerAtual = typeof document !== 'undefined' ? document.referrer || undefined : undefined;

  let salvo: UtmDados = {};
  try {
    const raw = sessionStorage.getItem(UTM_SESSION_KEY);
    if (raw) salvo = JSON.parse(raw) as UtmDados;
  } catch {
    salvo = {};
  }

  const temNovoUtm = Boolean(utmSource || utmMedium || utmCampaign || utmContent);
  const consolidado: UtmDados = temNovoUtm
    ? {
        utmSource,
        utmMedium,
        utmCampaign,
        utmContent,
        referrer: referrerAtual || salvo.referrer
      }
    : {
        utmSource: salvo.utmSource,
        utmMedium: salvo.utmMedium,
        utmCampaign: salvo.utmCampaign,
        utmContent: salvo.utmContent,
        referrer: salvo.referrer || referrerAtual
      };

  try {
    sessionStorage.setItem(UTM_SESSION_KEY, JSON.stringify(consolidado));
  } catch {
    // ignora storage bloqueado em modo privado restrito
  }

  return consolidado;
}

export function registrarAcessoPagina(pathname: string, search = '', tipoEvento = 'pageview'): void {
  if (typeof window === 'undefined') return;
  const rotaLimpa = pathname || '/';

  // Nunca contabiliza visitas do administrador no próprio painel interno, de navegador marcado como interno ou quando o usuário escolheu "Apenas Essenciais" na LGPD
  if (rotaLimpa.startsWith('/admin')) return;
  if (isNavegadorIgnoradoAuditoria()) return;
  if (obterPreferenciaConsentimentoLgpd() === 'essential') return;

  const chaveDedup = `${tipoEvento}:${rotaLimpa}${search}`;
  const agora = Date.now();
  if (ultimoEnvio && ultimoEnvio.chave === chaveDedup && agora - ultimoEnvio.timestamp < 2500) {
    return;
  }
  ultimoEnvio = { chave: chaveDedup, timestamp: agora };

  const atribuicao = resolverAtribuicaoUtm(search);
  const token = localStorage.getItem('nh_token');

  const payload = {
    rota: rotaLimpa,
    tipoEvento,
    visitanteId: obterVisitanteId(),
    sessaoId: obterSessaoId(),
    utmSource: atribuicao.utmSource,
    utmMedium: atribuicao.utmMedium,
    utmCampaign: atribuicao.utmCampaign,
    utmContent: atribuicao.utmContent,
    referrer: atribuicao.referrer
  };

  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  // Envio assíncrono não-bloqueante para nunca atrasar a navegação
  fetch(buildApiUrl('/api/publico/auditoria/acesso'), {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    keepalive: true
  }).catch(() => undefined);
}
