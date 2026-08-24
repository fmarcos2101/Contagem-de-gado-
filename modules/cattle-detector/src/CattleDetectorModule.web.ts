import { NativeModule, registerWebModule } from 'expo';

import type { DetectOptions, Detection } from './CattleDetector.types';

class CattleDetectorModule extends NativeModule {
  async isAvailable(): Promise<boolean> {
    return false;
  }

  async loadModel(_modelPath: string): Promise<boolean> {
    return false;
  }

  async detect(_imageUri: string, _options: DetectOptions): Promise<Detection[]> {
    return [];
  }
}

export default registerWebModule(CattleDetectorModule, 'CattleDetector');
