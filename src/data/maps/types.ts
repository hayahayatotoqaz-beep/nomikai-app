export type StationType = 'start' | 'blue' | 'red' | 'yellow';

export interface StationNode {
  id: string;
  name: string;
  type: StationType;
  /** SVG座標 (viewBox 0..960, 0..580) */
  x: number;
  y: number;
  /** 隣接している駅ID（必ず相互接続すること） */
  neighbors: string[];
  /** ご当地・名物ドリンク（演出＆お題のフレーバーに使用） */
  localDrink: string;
  /** 駅の一言メモ */
  flavor?: string;
}

export interface BoardMap {
  id: string;
  name: string;
  tagline: string;
  description: string;
  startStationId: string;
  viewBox: { width: number; height: number };
  /** 背景装飾のテーマ種別 */
  backdrop: 'izakaya' | 'japan';
  stations: StationNode[];
}
