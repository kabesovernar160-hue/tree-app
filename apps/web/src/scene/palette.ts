import type { TimeOfDay } from '../hooks/useTimeOfDay';

export interface ScenePalette {
  sky: [string, string, string];
  hillFar: string;
  hillNear: string;
  grass: string;
  grassDark: string;
  /** Тонировка поверх земли и деревьев (ночь/вечер) */
  tint: string;
  cloud: string;
}

export const SCENE: Record<TimeOfDay, ScenePalette> = {
  morning: {
    sky: ['#8ecdf3', '#ffd6b5', '#ffecd2'], hillFar: '#b8dd98', hillNear: '#9cd07a',
    grass: '#93d06c', grassDark: '#78b955', tint: 'rgba(255,190,140,0.08)', cloud: '#fff6ee',
  },
  day: {
    sky: ['#54b3ef', '#97d4f7', '#d6f1fd'], hillFar: '#a8dc8c', hillNear: '#8ccf6c',
    grass: '#88cd63', grassDark: '#6db54d', tint: 'rgba(0,0,0,0)', cloud: '#ffffff',
  },
  evening: {
    sky: ['#5b4b9c', '#e77e72', '#ffc487'], hillFar: '#a49f78', hillNear: '#8d9762',
    grass: '#80955a', grassDark: '#677d48', tint: 'rgba(255,120,80,0.12)', cloud: '#ffd2c2',
  },
  night: {
    sky: ['#0c1634', '#1c2a58', '#34467b'], hillFar: '#2a4a4c', hillNear: '#21403a',
    grass: '#24463a', grassDark: '#1b382e', tint: 'rgba(15,25,70,0.32)', cloud: '#3a4a78',
  },
};
