import { apiFetch } from '../config/apiConfig';

export interface UsuarioSessao {
  id: string;
  nome: string;
  email: string;
  perfil: 'administrador' | 'proprietario' | string;
  idProprietario?: string | null;
  slugPublico?: string | null;
  tipoPessoa?: 'PF' | 'PJ' | null;
  nomeNegocio?: string | null;
}

const TOKEN_KEY = 'nh_token';
const USER_KEY = 'nh_user';

export class AutenticacaoService {
  public static getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  public static getUsuario(): UsuarioSessao | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UsuarioSessao;
    } catch {
      return null;
    }
  }

  public static isAutenticado(): boolean {
    return Boolean(this.getToken() && this.getUsuario());
  }

  private static salvarSessao(token: string, usuario: UsuarioSessao): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(usuario));
    window.dispatchEvent(new CustomEvent('nh:auth-changed'));
  }

  public static limparSessao(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('nh_assinatura_cache');
    window.dispatchEvent(new CustomEvent('nh:auth-changed'));
  }

  public static async login(payload: {
    email: string;
    senha: string;
    turnstileToken?: string;
  }): Promise<UsuarioSessao> {
    const data = await apiFetch<{ sucesso: boolean; token: string; usuario: UsuarioSessao }>(
      '/api/autenticacao/login',
      {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify(payload)
      }
    );
    this.salvarSessao(data.token, data.usuario);
    return data.usuario;
  }

  public static async cadastrar(payload: {
    nome: string;
    email: string;
    senha: string;
    telefone: string;
    tipoPessoa: 'PF' | 'PJ';
    documento: string;
    nomeNegocio: string;
    categoria: string;
    whatsapp: string;
    turnstileToken?: string;
    aceiteLgpd: boolean;
  }): Promise<UsuarioSessao> {
    const data = await apiFetch<{ sucesso: boolean; token: string; usuario: UsuarioSessao }>(
      '/api/autenticacao/cadastrar',
      {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify(payload)
      }
    );
    this.salvarSessao(data.token, data.usuario);
    return data.usuario;
  }

  public static async logout(): Promise<void> {
    try {
      await apiFetch('/api/autenticacao/logout', { method: 'POST' });
    } catch {
      // encerra localmente mesmo offline
    } finally {
      this.limparSessao();
    }
  }

  public static async recuperarSenha(email: string, turnstileToken?: string): Promise<string> {
    const data = await apiFetch<{ sucesso: boolean; mensagem: string }>(
      '/api/autenticacao/recuperar-senha',
      {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email, turnstileToken })
      }
    );
    return data.mensagem;
  }

  public static async redefinirSenha(token: string, novaSenha: string): Promise<string> {
    const data = await apiFetch<{ sucesso: boolean; mensagem: string }>(
      '/api/autenticacao/redefinir-senha',
      {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ token, novaSenha })
      }
    );
    return data.mensagem;
  }
}
