import type { AppBackend } from '@/db/backend';
import { getDb } from '@/db/client';
import type { Deteccao, Imagem, LevantamentoResumo, Propriedade } from '@/domain/types';

export async function createSqliteBackend(): Promise<AppBackend> {
  await getDb();
  return sqliteBackend;
}

const sqliteBackend: AppBackend = {
  async listarPropriedades() {
    const db = await getDb();
    return db.getAllAsync<Propriedade>(
      'SELECT id, nome, criado_em FROM propriedades ORDER BY nome COLLATE NOCASE'
    );
  },

  async buscarPropriedade(id) {
    const db = await getDb();
    const row = await db.getFirstAsync<Propriedade>(
      'SELECT id, nome, criado_em FROM propriedades WHERE id = ?',
      id
    );
    return row ?? null;
  },

  async criarPropriedade(nome) {
    const db = await getDb();
    const result = await db.runAsync(
      'INSERT INTO propriedades (nome, criado_em) VALUES (?, ?)',
      nome.trim(),
      new Date().toISOString()
    );
    return Number(result.lastInsertRowId);
  },

  async criarLevantamento(input) {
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
  },

  async buscarLevantamento(id) {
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
  },

  async listarLevantamentos() {
    const db = await getDb();
    return db.getAllAsync<LevantamentoResumo>(
      `SELECT l.id, l.propriedade_id, l.piquete, l.data, l.quantidade_animais, l.observacao,
              p.nome AS propriedade_nome,
              (SELECT COUNT(*) FROM imagens i WHERE i.levantamento_id = l.id) AS total_imagens
       FROM levantamentos l
       JOIN propriedades p ON p.id = l.propriedade_id
       ORDER BY l.data DESC, l.id DESC`
    );
  },

  async atualizarQuantidadeLevantamento(id, quantidade) {
    const db = await getDb();
    await db.runAsync('UPDATE levantamentos SET quantidade_animais = ? WHERE id = ?', quantidade, id);
  },

  async recalcularQuantidade(levantamentoId) {
    const db = await getDb();
    const row = await db.getFirstAsync<{ total: number }>(
      `SELECT COUNT(*) AS total
       FROM deteccoes d
       JOIN imagens i ON i.id = d.imagem_id
       WHERE i.levantamento_id = ?`,
      levantamentoId
    );
    const total = row?.total ?? 0;
    await sqliteBackend.atualizarQuantidadeLevantamento(levantamentoId, total);
    return total;
  },

  async inserirImagem(input) {
    const db = await getDb();
    const result = await db.runAsync(
      `INSERT INTO imagens (levantamento_id, caminho_arquivo, quantidade_detectada)
       VALUES (?, ?, 0)`,
      input.levantamento_id,
      input.caminho_arquivo
    );
    return Number(result.lastInsertRowId);
  },

  async listarImagens(levantamentoId) {
    const db = await getDb();
    return db.getAllAsync<Imagem>(
      `SELECT id, levantamento_id, caminho_arquivo, quantidade_detectada
       FROM imagens
       WHERE levantamento_id = ?
       ORDER BY id`,
      levantamentoId
    );
  },

  async atualizarQuantidadeImagem(id, quantidade) {
    const db = await getDb();
    await db.runAsync('UPDATE imagens SET quantidade_detectada = ? WHERE id = ?', quantidade, id);
  },

  async listarDeteccoes(imagemId) {
    const db = await getDb();
    return db.getAllAsync<Deteccao>(
      `SELECT id, imagem_id, x, y, largura, altura, confianca
       FROM deteccoes
       WHERE imagem_id = ?
       ORDER BY id`,
      imagemId
    );
  },

  async substituirDeteccoes(imagemId, boxes) {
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
      await sqliteBackend.atualizarQuantidadeImagem(imagemId, boxes.length);
    });
  },

  async adicionarDeteccao(imagemId, box, levantamentoId) {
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
    await sqliteBackend.atualizarQuantidadeImagem(imagemId, count?.total ?? 0);
    await sqliteBackend.recalcularQuantidade(levantamentoId);
    return Number(result.lastInsertRowId);
  },

  async removerDeteccao(deteccaoId, imagemId, levantamentoId) {
    const db = await getDb();
    await db.runAsync('DELETE FROM deteccoes WHERE id = ?', deteccaoId);
    const count = await db.getFirstAsync<{ total: number }>(
      'SELECT COUNT(*) AS total FROM deteccoes WHERE imagem_id = ?',
      imagemId
    );
    await sqliteBackend.atualizarQuantidadeImagem(imagemId, count?.total ?? 0);
    await sqliteBackend.recalcularQuantidade(levantamentoId);
  },
};
