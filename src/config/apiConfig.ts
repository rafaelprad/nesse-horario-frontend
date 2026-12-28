export const API_BASE_URL = (
  process.env.REACT_APP_API_URL || 'http://localhost:4100'
).replace(/\/+$/, '');

export const PUBLIC_DOMAIN = (
  process.env.REACT_APP_PUBLIC_DOMAIN || 'nessehorario.com.br'
).replace(/^https?:\/\//, '');

export function buildApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${cleanPath}`;
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit & { timeoutMs?: number; skipAuth?: boolean } = {}
): Promise<T> {
  const { timeoutMs = 20000, skipAuth = false, headers = {}, ...rest } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const token = !skipAuth ? localStorage.getItem('nh_token') : null;
  const mergedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string>)
  };
  if (token) {
    mergedHeaders.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(buildApiUrl(path), {
      ...rest,
      headers: mergedHeaders,
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 402 || data?.codigo === 'ASSINATURA_INATIVA') {
      window.dispatchEvent(new CustomEvent('nh:paywall-blocked'));
      const err = new Error(data?.mensagem || 'Assinatura ativa obrigatória.') as Error & {
        status?: number;
        codigo?: string;
      };
      err.status = 402;
      err.codigo = 'ASSINATURA_INATIVA';
      throw err;
    }

    if (response.status === 401 && !skipAuth) {
      localStorage.removeItem('nh_token');
      localStorage.removeItem('nh_user');
      window.dispatchEvent(new CustomEvent('nh:session-expired'));
    }

    if (!response.ok) {
      const err = new Error(data?.mensagem || `Erro HTTP ${response.status}`) as Error & {
        status?: number;
      };
      err.status = response.status;
      throw err;
    }

    return data as T;
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error(
        'O servidor demorou para responder (tempo limite excedido). Verifique se o backend está em execução e tente novamente.'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}
