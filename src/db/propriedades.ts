import { getDb } from '@/db/client';
import type { Propriedade } from '@/domain/types';

export async function listarPropriedades(): Promise<Propriedade[]> {
  const db = await getDb();
  return db.getAllAsync<Propriedade>(
    'SELECT id, nome, criado_em FROM propriedades ORDER BY nome COLLATE NOCASE'
  );
}

export async function buscarPropriedade(id: number): Promise<Propriedade | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Propriedade>(
    'SELECT id, nome, criado_em FROM propriedades WHERE id = ?',
    id
  );
  return row ?? null;
}

export async function criarPropriedade(nome: string): Promise<number> {
  const db = await getDb();
  const result = await db.runAsync(
    'INSERT INTO propriedades (nome, criado_em) VALUES (?, ?)',
    nome.trim(),
    new Date().toISOString()
  );
  return Number(result.lastInsertRowId);
}
