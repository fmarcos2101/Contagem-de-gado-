import { substituirDeteccoes } from '@/db/deteccoes';
import { inserirImagem, listarImagens } from '@/db/imagens';
import { criarLevantamento, recalcularQuantidade } from '@/db/levantamentos';
import { detectAnimals } from '@/ml/detector';
import { copiarImagensDoDrone } from '@/services/imageImport';

export async function criarLevantamentoComImagens(input: {
  propriedadeId: number;
  piquete: string;
  data: string;
  observacao?: string;
  imageUris: string[];
}): Promise<number> {
  const levantamentoId = await criarLevantamento({
    propriedade_id: input.propriedadeId,
    piquete: input.piquete,
    data: input.data,
    observacao: input.observacao,
  });

  const caminhos = await copiarImagensDoDrone(levantamentoId, input.imageUris);
  for (const caminho of caminhos) {
    await inserirImagem({
      levantamento_id: levantamentoId,
      caminho_arquivo: caminho,
    });
  }

  return levantamentoId;
}

export async function processarLevantamento(
  levantamentoId: number,
  onProgress: (current: number, total: number) => void
): Promise<void> {
  const imagens = await listarImagens(levantamentoId);
  for (let i = 0; i < imagens.length; i += 1) {
    onProgress(i + 1, imagens.length);
    const boxes = await detectAnimals(imagens[i].caminho_arquivo);
    await substituirDeteccoes(imagens[i].id, boxes);
  }
  await recalcularQuantidade(levantamentoId);
}
