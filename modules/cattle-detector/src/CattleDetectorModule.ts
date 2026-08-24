import { NativeModule, requireNativeModule } from 'expo';

import type { DetectOptions, Detection } from './CattleDetector.types';

declare class CattleDetectorNativeModule extends NativeModule {
  isAvailable(): Promise<boolean>;
  loadModel(modelPath: string): Promise<boolean>;
  detect(imageUri: string, options: DetectOptions): Promise<Detection[]>;
}

export default requireNativeModule<CattleDetectorNativeModule>('CattleDetector');
