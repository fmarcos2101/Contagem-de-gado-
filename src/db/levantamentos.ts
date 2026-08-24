import { getDb } from '@/db/client';
import type { LevantamentoResumo } from '@/domain/types';

export async function criarLevantamento(input: {
  propriedade_id: number;
  piquete: string;
  data: string;
  observacao?: string;
}): Promise<number> {
  const db = await getDb();
  const result = await db.runAsync(
    `INSERT INTO levantamentos (propriedade_id, piquete, data, quantidade_animais, observacao)
     VALUES (?, ?, ?, 0, ?)`,
    input.propriedade_id,
    input.piquete.trim(),
    input.data,
    input.observacao?.trim() || null
  );
  return Number(result.lastInsertRowId);
}

export async function buscarLevantamento(id: number): Promise<LevantamentoResumo | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<LevantamentoResumo>(
    `SELECT l.id, l.propriedade_id, l.piquete, l.data, l.quantidade_animais, l.observacao,
            p.nome AS propriedade_nome,
            (SELECT COUNT(*) FROM imagens i WHERE i.levantamento_id = l.id) AS total_imagens
     FROM levantamentos l
     JOIN propriedades p ON p.id = l.propriedade_id
     WHERE l.id = ?`,
    id
  );
  return row ?? null;
}

export async function listarLevantamentos(): Promise<LevantamentoResumo[]> {
  const db = await getDb();
  return db.getAllAsync<LevantamentoResumo>(
    `SELECT l.id, l.propriedade_id, l.piquete, l.data, l.quantidade_animais, l.observacao,
            p.nome AS propriedade_nome,
            (SELECT COUNT(*) FROM imagens i WHERE i.levantamento_id = l.id) AS total_imagens
     FROM levantamentos l
     JOIN propriedades p ON p.id = l.propriedade_id
     ORDER BY l.data DESC, l.id DESC`
  );
}

export async function atualizarQuantidadeLevantamento(
  id: number,
  quantidade: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE levantamentos SET quantidade_animais = ? WHERE id = ?', quantidade, id);
}

export async function recalcularQuantidade(levantamentoId: number): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COUNT(*) AS total
     FROM deteccoes d
     JOIN imagens i ON i.id = d.imagem_id
     WHERE i.levantamento_id = ?`,
    levantamentoId
  );
  const total = row?.total ?? 0;
  await atualizarQuantidadeLevantamento(levantamentoId, total);
  return total;
}
