export type Propriedade = {
  id: number;
  nome: string;
  criado_em: string;
};

export type Levantamento = {
  id: number;
  propriedade_id: number;
  piquete: string;
  data: string;
  quantidade_animais: number;
  observacao: string | null;
};

export type LevantamentoResumo = Levantamento & {
  propriedade_nome: string;
  total_imagens: number;
};

export type Imagem = {
  id: number;
  levantamento_id: number;
  caminho_arquivo: string;
  quantidade_detectada: number;
};

export type Deteccao = {
  id: number;
  imagem_id: number;
  x: number;
  y: number;
  largura: number;
  altura: number;
  confianca: number;
};

export type BoundingBox = {
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
  classId?: number;
};
