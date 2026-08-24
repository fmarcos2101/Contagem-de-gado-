import { backend } from '@/db/backend';

export const criarLevantamento = (
  input: Parameters<ReturnType<typeof backend>['criarLevantamento']>[0]
) => backend().criarLevantamento(input);

export const buscarLevantamento = (id: number) => backend().buscarLevantamento(id);
export const listarLevantamentos = () => backend().listarLevantamentos();
export const atualizarQuantidadeLevantamento = (id: number, quantidade: number) =>
  backend().atualizarQuantidadeLevantamento(id, quantidade);
export const recalcularQuantidade = (levantamentoId: number) =>
  backend().recalcularQuantidade(levantamentoId);
