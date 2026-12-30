import { izakayaLineMap } from './izakayaLine';
import { japanTourMap } from './japanTour';
import type { BoardMap } from './types';

export * from './types';

/**
 * 利用可能なマップ一覧
 * 新しいマップを増やす場合は、別ファイルを作成してここに追加するだけでタイトル画面に反映されます。
 */
export const BOARD_MAPS: BoardMap[] = [izakayaLineMap, japanTourMap];

export function getMapById(mapId: string): BoardMap {
  return BOARD_MAPS.find((m) => m.id === mapId) ?? BOARD_MAPS[0];
}
