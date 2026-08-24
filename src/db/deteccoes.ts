import { getDb } from '@/db/client';
import { atualizarQuantidadeImagem } from '@/db/imagens';
import { recalcularQuantidade } from '@/db/levantamentos';
import type { BoundingBox, Deteccao } from '@/domain/types';

export async function listarDeteccoes(imagemId: number): Promise<Deteccao[]> {
  const db = await getDb();
  return db.getAllAsync<Deteccao>(
    `SELECT id, imagem_id, x, y, largura, altura, confianca
     FROM deteccoes
     WHERE imagem_id = ?
     ORDER BY id`,
    imagemId
  );
}

export async function substituirDeteccoes(
  imagemId: number,
  boxes: BoundingBox[]
): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM deteccoes WHERE imagem_id = ?', imagemId);
    for (const box of boxes) {
      await db.runAsync(
        `INSERT INTO deteccoes (imagem_id, x, y, largura, altura, confianca)
         VALUES (?, ?, ?, ?, ?, ?)`,
        imagemId,
        box.x,
        box.y,
        box.width,
        box.height,
        box.confidence
      );
    }
    await atualizarQuantidadeImagem(imagemId, boxes.length);
  });
}

export async function adicionarDeteccao(
  imagemId: number,
  box: BoundingBox,
  levantamentoId: number
): Promise<number> {
  const db = await getDb();
  const result = await db.runAsync(
    `INSERT INTO deteccoes (imagem_id, x, y, largura, altura, confianca)
     VALUES (?, ?, ?, ?, ?, ?)`,
    imagemId,
    box.x,
    box.y,
    box.width,
    box.height,
    box.confidence
  );
  const count = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM deteccoes WHERE imagem_id = ?',
    imagemId
  );
  await atualizarQuantidadeImagem(imagemId, count?.total ?? 0);
  await recalcularQuantidade(levantamentoId);
  return Number(result.lastInsertRowId);
}

export async function removerDeteccao(
  deteccaoId: number,
  imagemId: number,
  levantamentoId: number
): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM deteccoes WHERE id = ?', deteccaoId);
  const count = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM deteccoes WHERE imagem_id = ?',
    imagemId
  );
  await atualizarQuantidadeImagem(imagemId, count?.total ?? 0);
  await recalcularQuantidade(levantamentoId);
}
