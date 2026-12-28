import { openDB, IDBPDatabase } from 'idb';
import { apiFetch } from '../config/apiConfig';

export interface OutboxRecord {
  id: string;
  entidade: string;
  chaveExterna: string;
  operacao: 'upsert' | 'delete';
  payload: Record<string, unknown>;
  clientUpdatedAt: string;
  tentativas: number;
}

const DB_VERSION = 1;

async function getDb(userId: string): Promise<IDBPDatabase> {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return openDB(`NesseHorarioDB_u_${safeId}`, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('cache_colecoes')) {
        db.createObjectStore('cache_colecoes', { keyPath: 'chave' });
      }
      if (!db.objectStoreNames.contains('sync_outbox')) {
        db.createObjectStore('sync_outbox', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('sync_meta')) {
        db.createObjectStore('sync_meta', { keyPath: 'chave' });
      }
    }
  });
}

export class OfflineSyncService {
  public static async salvarCacheLocal<T>(userId: string, chave: string, dados: T): Promise<void> {
    try {
      const db = await getDb(userId);
      await db.put('cache_colecoes', {
        chave,
        dados,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.warn('⚠️ Falha ao salvar cache IndexedDB:', err);
    }
  }

  public static async lerCacheLocal<T>(userId: string, chave: string): Promise<T | null> {
    try {
      const db = await getDb(userId);
      const item = await db.get('cache_colecoes', chave);
      return item ? (item.dados as T) : null;
    } catch {
      return null;
    }
  }

  public static async enfileirarMutacao(
    userId: string,
    entidade: string,
    chaveExterna: string,
    payload: Record<string, unknown>,
    operacao: 'upsert' | 'delete' = 'upsert'
  ): Promise<void> {
    const db = await getDb(userId);
    const record: OutboxRecord = {
      id: `${entidade}:${chaveExterna}:${Date.now()}`,
      entidade,
      chaveExterna,
      operacao,
      payload,
      clientUpdatedAt: new Date().toISOString(),
      tentativas: 0
    };
    await db.put('sync_outbox', record);
    window.dispatchEvent(new CustomEvent('nh:outbox-updated'));
  }

  public static async contarPendencias(userId: string): Promise<number> {
    try {
      const db = await getDb(userId);
      return await db.count('sync_outbox');
    } catch {
      return 0;
    }
  }

  public static async sincronizarBidirecional(userId: string): Promise<{
    sucesso: boolean;
    enviados: number;
    recebidos: number;
  }> {
    if (!navigator.onLine) {
      return { sucesso: false, enviados: 0, recebidos: 0 };
    }

    const db = await getDb(userId);
    const pendentes = (await db.getAll('sync_outbox')) as OutboxRecord[];
    let enviados = 0;

    if (pendentes.length > 0) {
      await apiFetch('/api/sync/push', {
        method: 'POST',
        timeoutMs: 20000,
        body: JSON.stringify({
          items: pendentes.map((p) => ({
            entidade: p.entidade,
            chaveExterna: p.chaveExterna,
            payload: p.payload,
            clientUpdatedAt: p.clientUpdatedAt,
            deletedAt: p.operacao === 'delete' ? p.clientUpdatedAt : null
          }))
        })
      });

      const tx = db.transaction('sync_outbox', 'readwrite');
      for (const item of pendentes) {
        await tx.store.delete(item.id);
      }
      await tx.done;
      enviados = pendentes.length;
    }

    const meta = await db.get('sync_meta', 'lastPulledAt');
    const sinceParam = meta?.valor ? `?since=${encodeURIComponent(meta.valor)}` : '';
    const pullRes = await apiFetch<{
      sucesso: boolean;
      serverTime: string;
      items: Array<{ entidade: string; chaveExterna: string; payload: unknown }>;
    }>(`/api/sync/pull${sinceParam}`, { timeoutMs: 20000 });

    await db.put('sync_meta', {
      chave: 'lastPulledAt',
      valor: pullRes.serverTime || new Date().toISOString()
    });

    window.dispatchEvent(new CustomEvent('nh:outbox-updated'));
    return {
      sucesso: true,
      enviados,
      recebidos: Array.isArray(pullRes.items) ? pullRes.items.length : 0
    };
  }
}
