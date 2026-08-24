import { getDb } from '@/db/client';
import type { Imagem } from '@/domain/types';

export async function inserirImagem(input: {
  levantamento_id: number;
  caminho_arquivo: string;
}): Promise<number> {
  const db = await getDb();
  const result = await db.runAsync(
    `INSERT INTO imagens (levantamento_id, caminho_arquivo, quantidade_detectada)
     VALUES (?, ?, 0)`,
    input.levantamento_id,
    input.caminho_arquivo
  );
  return Number(result.lastInsertRowId);
}

export async function listarImagens(levantamentoId: number): Promise<Imagem[]> {
  const db = await getDb();
  return db.getAllAsync<Imagem>(
    `SELECT id, levantamento_id, caminho_arquivo, quantidade_detectada
     FROM imagens
     WHERE levantamento_id = ?
     ORDER BY id`,
    levantamentoId
  );
}

export async function atualizarQuantidadeImagem(id: number, quantidade: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE imagens SET quantidade_detectada = ? WHERE id = ?', quantidade, id);
}
