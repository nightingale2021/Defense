/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  WON = 'WON',
  LOST = 'LOST',
}

export interface Point {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  x: number;
  y: number;
}

export interface EnemyRocket extends Entity {
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  speed: number;
  rotation: number;
}

export interface InterceptorMissile extends Entity {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  speed: number;
  progress: number; // 0 to 1
}

export interface Explosion extends Entity {
  radius: number;
  maxRadius: number;
  growing: boolean;
  done: boolean;
}

export interface Battery {
  id: number;
  x: number;
  y: number;
  missiles: number;
  maxMissiles: number;
  active: boolean;
}

export interface City {
  id: number;
  x: number;
  y: number;
  active: boolean;
}

export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 600;
export const POINTS_PER_KILL = 20;
export const SCORE_PER_LEVEL = 500;
