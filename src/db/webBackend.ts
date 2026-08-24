import type { AppBackend } from '@/db/backend';
import type { Deteccao, Imagem, Levantamento, Propriedade } from '@/domain/types';

const STORAGE_KEY = 'contagem-gado-web';

type State = {
  next: { propriedades: number; levantamentos: number; imagens: number; deteccoes: number };
  propriedades: Propriedade[];
  levantamentos: Levantamento[];
  imagens: Imagem[];
  deteccoes: Deteccao[];
};

function emptyState(): State {
  return {
    next: { propriedades: 1, levantamentos: 1, imagens: 1, deteccoes: 1 },
    propriedades: [],
    levantamentos: [],
    imagens: [],
    deteccoes: [],
  };
}

function load(): State {
  if (typeof localStorage === 'undefined') return emptyState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as State) : emptyState();
  } catch {
    return emptyState();
  }
}

function save(state: State) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function resumo(state: State, item: Levantamento) {
  const propriedade = state.propriedades.find((row) => row.id === item.propriedade_id);
  return {
    ...item,
    propriedade_nome: propriedade?.nome ?? 'Propriedade',
    total_imagens: state.imagens.filter((row) => row.levantamento_id === item.id).length,
  };
}

export function createWebBackend(): AppBackend {
  let state = load();

  const persist = () => save(state);

  return {
    async listarPropriedades() {
      return [...state.propriedades].sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
    },
    async buscarPropriedade(id) {
      return state.propriedades.find((row) => row.id === id) ?? null;
    },
    async criarPropriedade(nome) {
      const item: Propriedade = {
        id: state.next.propriedades++,
        nome: nome.trim(),
        criado_em: new Date().toISOString(),
      };
      state.propriedades.push(item);
      persist();
      return item.id;
    },
    async criarLevantamento(input) {
      const item: Levantamento = {
        id: state.next.levantamentos++,
        propriedade_id: input.propriedade_id,
        piquete: input.piquete.trim(),
        data: input.data,
        quantidade_animais: 0,
        observacao: input.observacao?.trim() || null,
      };
      state.levantamentos.push(item);
      persist();
      return item.id;
    },
    async buscarLevantamento(id) {
      const item = state.levantamentos.find((row) => row.id === id);
      return item ? resumo(state, item) : null;
    },
    async listarLevantamentos() {
      return [...state.levantamentos]
        .sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id)
        .map((item) => resumo(state, item));
    },
    async atualizarQuantidadeLevantamento(id, quantidade) {
      const item = state.levantamentos.find((row) => row.id === id);
      if (item) item.quantidade_animais = quantidade;
      persist();
    },
    async recalcularQuantidade(levantamentoId) {
      const imageIds = new Set(
        state.imagens.filter((row) => row.levantamento_id === levantamentoId).map((row) => row.id)
      );
      const total = state.deteccoes.filter((row) => imageIds.has(row.imagem_id)).length;
      const item = state.levantamentos.find((row) => row.id === levantamentoId);
      if (item) item.quantidade_animais = total;
      persist();
      return total;
    },
    async inserirImagem(input) {
      const item: Imagem = {
        id: state.next.imagens++,
        levantamento_id: input.levantamento_id,
        caminho_arquivo: input.caminho_arquivo,
        quantidade_detectada: 0,
      };
      state.imagens.push(item);
      persist();
      return item.id;
    },
    async listarImagens(levantamentoId) {
      return state.imagens.filter((row) => row.levantamento_id === levantamentoId);
    },
    async atualizarQuantidadeImagem(id, quantidade) {
      const item = state.imagens.find((row) => row.id === id);
      if (item) item.quantidade_detectada = quantidade;
      persist();
    },
    async listarDeteccoes(imagemId) {
      return state.deteccoes.filter((row) => row.imagem_id === imagemId);
    },
    async substituirDeteccoes(imagemId, boxes) {
      state.deteccoes = state.deteccoes.filter((row) => row.imagem_id !== imagemId);
      for (const box of boxes) {
        state.deteccoes.push({
          id: state.next.deteccoes++,
          imagem_id: imagemId,
          x: box.x,
          y: box.y,
          largura: box.width,
          altura: box.height,
          confianca: box.confidence,
        });
      }
      const imagem = state.imagens.find((row) => row.id === imagemId);
      if (imagem) imagem.quantidade_detectada = boxes.length;
      persist();
    },
    async adicionarDeteccao(imagemId, box, levantamentoId) {
      const item: Deteccao = {
        id: state.next.deteccoes++,
        imagem_id: imagemId,
        x: box.x,
        y: box.y,
        largura: box.width,
        altura: box.height,
        confianca: box.confidence,
      };
      state.deteccoes.push(item);
      const imagem = state.imagens.find((row) => row.id === imagemId);
      if (imagem) {
        imagem.quantidade_detectada = state.deteccoes.filter((row) => row.imagem_id === imagemId).length;
      }
      await this.recalcularQuantidade(levantamentoId);
      persist();
      return item.id;
    },
    async removerDeteccao(deteccaoId, imagemId, levantamentoId) {
      state.deteccoes = state.deteccoes.filter((row) => row.id !== deteccaoId);
      const imagem = state.imagens.find((row) => row.id === imagemId);
      if (imagem) {
        imagem.quantidade_detectada = state.deteccoes.filter((row) => row.imagem_id === imagemId).length;
      }
      await this.recalcularQuantidade(levantamentoId);
      persist();
    },
  };
}
