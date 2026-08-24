import CattleDetectorModule from './src/CattleDetectorModule';
export type { DetectOptions, Detection } from './src/CattleDetector.types';

export async function isAvailable(): Promise<boolean> {
  try {
    return await CattleDetectorModule.isAvailable();
  } catch {
    return false;
  }
}

export async function loadModel(modelPath: string): Promise<boolean> {
  return CattleDetectorModule.loadModel(modelPath);
}

export async function detect(
  imageUri: string,
  options: import('./src/CattleDetector.types').DetectOptions = {}
): Promise<import('./src/CattleDetector.types').Detection[]> {
  return CattleDetectorModule.detect(imageUri, options);
}

export default CattleDetectorModule;
