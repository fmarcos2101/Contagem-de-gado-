import { detect as nativeDetect, isAvailable, loadModel } from 'cattle-detector';

import { YOLO } from '@/ml/constants';
import type { BoundingBox } from '@/domain/types';

let modelReady = false;
let nativeReady: boolean | null = null;

export async function detectorAvailable(): Promise<boolean> {
  if (nativeReady != null) return nativeReady;
  try {
    nativeReady = await isAvailable();
  } catch {
    nativeReady = false;
  }
  return nativeReady;
}

export async function ensureModelLoaded(): Promise<boolean> {
  if (modelReady) return true;
  const available = await detectorAvailable();
  if (!available) return false;

  try {
    await loadModel('');
    modelReady = true;
    return true;
  } catch (error) {
    console.warn('Falha ao carregar modelo ONNX', error);
    return false;
  }
}

export async function detectAnimals(imageUri: string): Promise<BoundingBox[]> {
  const loaded = await ensureModelLoaded();
  if (!loaded) {
    return [];
  }

  const detections = await nativeDetect(imageUri, {
    confidenceThreshold: YOLO.confidenceThreshold,
    nmsIou: YOLO.nmsIou,
    classIds: [YOLO.cocoCowClassId],
    tileSize: YOLO.tileSize,
    overlap: YOLO.overlap,
  });

  return detections.map((item) => ({
    x: item.x,
    y: item.y,
    width: item.width,
    height: item.height,
    confidence: item.confidence,
    classId: item.classId,
  }));
}
