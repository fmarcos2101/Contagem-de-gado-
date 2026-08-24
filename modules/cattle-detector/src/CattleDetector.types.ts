export type Detection = {
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
  classId: number;
};

export type DetectOptions = {
  confidenceThreshold?: number;
  nmsIou?: number;
  classIds?: number[];
  tileSize?: number;
  overlap?: number;
};
