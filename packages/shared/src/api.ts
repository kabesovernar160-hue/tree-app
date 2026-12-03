export interface TreeDto {
  stage: number;
  stageName: string;
  growthPoints: number;
  nextStageAt: number | null;
  health: number;
  wilting: boolean;
  streak: number;
  canWater: boolean;
  /** ISO-время, когда снова можно поливать (null — можно сейчас) */
  nextWaterAt: string | null;
  /** Серверное время ответа, ISO — клиент считает таймер относительно него */
  serverTime: string;
  cooldownHours: number;
}

export interface ApiError {
  error: string;
  nextWaterAt?: string;
}
