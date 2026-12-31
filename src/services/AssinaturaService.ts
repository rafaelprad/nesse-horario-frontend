import { apiFetch } from '../config/apiConfig';

export interface ValorPlano {
  id: string;
  periodicidade: 'mensal' | 'anual';
  moeda: string;
  valor: string;
}

export interface PlanoSaaS {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  perfilAlvo: string;
  destaque: boolean;
  limiteProfissionais?: number;
  recursos: string[];
  valores: ValorPlano[];
}

export interface StatusAssinatura {
  ativo: boolean;
  isento: boolean;
  emTrial: boolean;
  diasRestantesTrial: number;
  podeIniciarTrial: boolean;
  limiteProfissionais?: number;
  dataFim: string | null;
  motivo: string;
  plano: string | null;
  stripeConfigurado?: boolean;
  assinatura?: {
    id: string;
    status: string;
    isTrial?: boolean;
    periodicidade: string;
    dataFim: string | null;
    cancelarAoFimPeriodo?: boolean;
    canceladaEm?: string | null;
    stripeSubscriptionId?: string | null;
  } | null;
}

const CACHE_KEY = 'nh_assinatura_cache';

export class AssinaturaService {
  public static async listarPlanos(): Promise<PlanoSaaS[]> {
    const temToken = Boolean(localStorage.getItem('nh_token'));
    const res = await apiFetch<{ sucesso: boolean; planos: PlanoSaaS[] }>('/api/assinatura/planos', {
      skipAuth: !temToken
    });
    return res.planos || [];
  }

  public static async verificarMinhaAssinatura(): Promise<StatusAssinatura> {
    try {
      const res = await apiFetch<StatusAssinatura & { sucesso: boolean }>('/api/assinatura/minha');
      const status: StatusAssinatura = {
        ativo: Boolean(res.ativo),
        isento: Boolean(res.isento),
        emTrial: Boolean(res.emTrial),
        diasRestantesTrial: Number(res.diasRestantesTrial || 0),
        podeIniciarTrial: Boolean(res.podeIniciarTrial),
        limiteProfissionais: Number(res.limiteProfissionais || 1),
        dataFim: res.dataFim || null,
        motivo: res.motivo,
        plano: res.plano || null,
        stripeConfigurado: res.stripeConfigurado,
        assinatura: res.assinatura || null
      };
      if (status.ativo) {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ ...status, cachedAt: Date.now() }));
      } else {
        localStorage.removeItem(CACHE_KEY);
      }
      return status;
    } catch {
      if (!navigator.onLine) {
        const raw = localStorage.getItem(CACHE_KEY);
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as StatusAssinatura & { cachedAt: number };
            if (parsed.ativo && Date.now() - parsed.cachedAt < 12 * 60 * 60 * 1000) {
              return parsed;
            }
          } catch {
            // ignore
          }
        }
      }
      return {
        ativo: false,
        isento: false,
        emTrial: false,
        diasRestantesTrial: 0,
        podeIniciarTrial: false,
        dataFim: null,
        motivo: 'erro_verificacao',
        plano: null
      };
    }
  }

  public static async iniciarTrial7Dias(): Promise<{ sucesso: boolean; mensagem: string }> {
    const res = await apiFetch<{ sucesso: boolean; mensagem: string }>('/api/assinatura/iniciar-trial', {
      method: 'POST'
    });
    localStorage.removeItem(CACHE_KEY);
    return res;
  }

  public static async iniciarCheckoutStripe(params: {
    codigoPlano: string;
    periodicidade: 'mensal' | 'anual';
    moeda?: string;
    metodoPagamento?: 'cartao' | 'pix';
  }): Promise<{ sessionId: string; checkoutUrl: string; metodoPagamento?: 'cartao' | 'pix' }> {
    return apiFetch<{
      sucesso: boolean;
      sessionId: string;
      checkoutUrl: string;
      metodoPagamento?: 'cartao' | 'pix';
    }>('/api/pagamento/checkout', {
      method: 'POST',
      body: JSON.stringify({
        codigoPlano: params.codigoPlano,
        periodicidade: params.periodicidade,
        moeda: params.moeda || 'BRL',
        metodoPagamento: params.metodoPagamento || 'cartao'
      })
    });
  }

  public static async verificarSessaoStripe(
    sessionId: string
  ): Promise<{ pago: boolean; aguardandoPix?: boolean; metodoPagamento?: 'cartao' | 'pix' }> {
    return apiFetch<{
      sucesso: boolean;
      pago: boolean;
      aguardandoPix?: boolean;
      metodoPagamento?: 'cartao' | 'pix';
    }>(`/api/pagamento/verificar-sessao/${encodeURIComponent(sessionId)}`);
  }

  public static async abrirPortalClienteStripe(): Promise<string> {
    const res = await apiFetch<{ sucesso: boolean; portalUrl: string }>('/api/pagamento/portal', {
      method: 'POST'
    });
    return res.portalUrl;
  }

  public static async cancelarMinhaAssinatura(payload: {
    imediato?: boolean;
    motivo?: string;
  }): Promise<{ sucesso: boolean; imediato: boolean; mensagem: string }> {
    const res = await apiFetch<{ sucesso: boolean; imediato: boolean; mensagem: string }>(
      '/api/assinatura/cancelar',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      }
    );
    localStorage.removeItem(CACHE_KEY);
    return res;
  }
}
