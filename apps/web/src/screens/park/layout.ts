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

// ---------- Глубина сцены ----------

/**
 * z-index деревьев по рядам (0 — передний). Между значениями оставлены «щели»: туда встают
 * прохожие, которые находятся между рядами (см. groundZ). Задний декор — 4, средний — 6.
 */
export const ROW_Z = [9, 7, 5] as const;

/** z-index того, кто стоит на земле на высоте y: перед деревьями ближнего к нему ряда и за дальними */
export function groundZ(l: ParkLayout, y: number): number {
  if (y >= l.rowsY[0]) return ROW_Z[0]; // как передние деревья, но слой жизни рисуется позже — значит впереди
  if (y >= l.rowsY[1]) return ROW_Z[1] + 1;
  if (y >= l.rowsY[2]) return ROW_Z[2] + 1;
  return 4; // за задним рядом, вровень с задним декором (рисуется позже — впереди него)
}

/** Масштаб перспективы на высоте y: у горизонта ~0.42, у переднего ряда 1 */
export function depthScale(l: ParkLayout, y: number): number {
  const t = (y - l.horizonY) / (l.rowsY[0] - l.horizonY);
  return 0.42 + 0.58 * Math.max(0, Math.min(1.15, t));
}
