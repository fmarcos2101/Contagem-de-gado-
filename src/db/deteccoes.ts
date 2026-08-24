import { backend } from '@/db/backend';
import type { BoundingBox } from '@/domain/types';

export const listarDeteccoes = (imagemId: number) => backend().listarDeteccoes(imagemId);
export const substituirDeteccoes = (imagemId: number, boxes: BoundingBox[]) =>
  backend().substituirDeteccoes(imagemId, boxes);
export const adicionarDeteccao = (
  imagemId: number,
  box: BoundingBox,
  levantamentoId: number
) => backend().adicionarDeteccao(imagemId, box, levantamentoId);
export const removerDeteccao = (deteccaoId: number, imagemId: number, levantamentoId: number) =>
  backend().removerDeteccao(deteccaoId, imagemId, levantamentoId);
