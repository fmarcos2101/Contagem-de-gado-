import { backend } from '@/db/backend';

export const inserirImagem = (input: { levantamento_id: number; caminho_arquivo: string }) =>
  backend().inserirImagem(input);
export const listarImagens = (levantamentoId: number) => backend().listarImagens(levantamentoId);
export const atualizarQuantidadeImagem = (id: number, quantidade: number) =>
  backend().atualizarQuantidadeImagem(id, quantidade);
