import type { CSSProperties } from 'react';
import css from './Skeleton.module.css';

export function Skeleton({ w = '100%', h = 16, r = 12, style }: { w?: number | string; h?: number | string; r?: number; style?: CSSProperties }) {
  return <div className={css.sk} style={{ width: w, height: h, borderRadius: r, ...style }} />;
}
