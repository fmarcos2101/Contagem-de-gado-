import type { BoundingBox, Deteccao, Imagem, LevantamentoResumo, Propriedade } from '@/domain/types';
import { createPlatformBackend } from '@/db/init';

export type AppBackend = {
  listarPropriedades(): Promise<Propriedade[]>;
  buscarPropriedade(id: number): Promise<Propriedade | null>;
  criarPropriedade(nome: string): Promise<number>;
  criarLevantamento(input: {
    propriedade_id: number;
    piquete: string;
    data: string;
    observacao?: string;
  }): Promise<number>;
  buscarLevantamento(id: number): Promise<LevantamentoResumo | null>;
  listarLevantamentos(): Promise<LevantamentoResumo[]>;
  atualizarQuantidadeLevantamento(id: number, quantidade: number): Promise<void>;
  recalcularQuantidade(levantamentoId: number): Promise<number>;
  inserirImagem(input: { levantamento_id: number; caminho_arquivo: string }): Promise<number>;
  listarImagens(levantamentoId: number): Promise<Imagem[]>;
  atualizarQuantidadeImagem(id: number, quantidade: number): Promise<void>;
  listarDeteccoes(imagemId: number): Promise<Deteccao[]>;
  substituirDeteccoes(imagemId: number, boxes: BoundingBox[]): Promise<void>;
  adicionarDeteccao(imagemId: number, box: BoundingBox, levantamentoId: number): Promise<number>;
  removerDeteccao(deteccaoId: number, imagemId: number, levantamentoId: number): Promise<void>;
};

let instance: AppBackend | null = null;

export async function initBackend(): Promise<AppBackend> {
  if (instance) return instance;
  instance = await createPlatformBackend();
  return instance;
}

export function backend(): AppBackend {
  if (!instance) {
    throw new Error('Banco local ainda não inicializado');
  }
  return instance;
}
