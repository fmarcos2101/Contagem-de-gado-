export const YOLO = {
  /** Classe "cow" no COCO. Modelos com 1 classe (gado) usam automaticamente a classe 0. */
  cocoCowClassId: 19,
  confidenceThreshold: 0.25,
  nmsIou: 0.45,
  tileSize: 960,
  overlap: 240,
  inputSize: 640,
} as const;

export const MODEL_FILENAME = 'yolov8n.onnx';
