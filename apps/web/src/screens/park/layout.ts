/**
 * Раскладка сада: 3 ряда по 2 участка с перспективой (задний ряд меньше и ближе к центру),
 * между ними — дорожка к горизонту. Считается в пикселях по размеру экрана.
 * Слоты 0–1 — передний ряд, 2–3 — средний, 4–5 — задний.
 */
export interface SlotPos {
  /** Центр основания ствола */
  x: number;
  y: number;
  /** Ширина рисунка дерева */
  artW: number;
  row: number;
}

export interface ParkLayout {
  width: number;
  height: number;
  horizonY: number;
  slots: SlotPos[];
  /** Полуширина дорожки на высоте y */
  pathHalf: (y: number) => number;
  rowsY: number[];
}

const ROW_SCALE = [1, 0.84, 0.7];
const ROW_SPREAD = [0.245, 0.205, 0.17];
/** Сколько места снизу у ряда занимает табличка с именем */
export const TAG_H = 34;

export function parkLayout(width: number, height: number, top: number, bottom: number, slots: number): ParkLayout {
  const usable = Math.max(300, height - top - bottom);
  const base = Math.min(width * 0.4, usable * 0.27, 200);
  const rowsY: number[] = [];
  let y = height - bottom - TAG_H - 4;
  for (let r = 0; r < 3; r++) {
    rowsY.push(y);
    const art = base * ROW_SCALE[r];
    // следующий (дальний) ряд — над кроной этого с запасом под табличку
    y = y - art * 1.2 * 0.78 - TAG_H - 2;
  }
  const backArt = base * ROW_SCALE[2];
  const horizonY = rowsY[2] - backArt * 0.55;
  const bottomY = height;
  const pathHalf = (py: number) => {
    const t = Math.max(0, Math.min(1, (py - horizonY) / (bottomY - horizonY)));
    return width * (0.025 + 0.075 * t);
  };
  return {
    width,
    height,
    horizonY,
    rowsY,
    pathHalf,
    slots: Array.from({ length: slots }, (_, i) => {
      const row = Math.min(2, Math.floor(i / 2));
      const side = i % 2 === 0 ? -1 : 1;
      return { x: width / 2 + side * width * ROW_SPREAD[row], y: rowsY[row], artW: base * ROW_SCALE[row], row };
    }),
  };
}
