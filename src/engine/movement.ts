import type { BoardMap, StationNode } from '../data/maps/types';

export function buildStationMap(board: BoardMap): Map<string, StationNode> {
  return new Map(board.stations.map((s) => [s.id, s]));
}

/**
 * 指定駅から全駅への最短ステップ数をBFSで計算する
 */
export function computeDistancesFrom(board: BoardMap, targetStationId: string): Record<string, number> {
  const stationById = buildStationMap(board);
  const dist: Record<string, number> = { [targetStationId]: 0 };
  const queue: string[] = [targetStationId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentDist = dist[current];
    const node = stationById.get(current);
    if (!node) continue;
    for (const neighbor of node.neighbors) {
      if (dist[neighbor] === undefined) {
        dist[neighbor] = currentDist + 1;
        queue.push(neighbor);
      }
    }
  }
  return dist;
}

/**
 * 現在駅から次の1マスとして進める隣接駅一覧を返す。
 * 直前の駅（prevStationId）への即Uターンは除外し、行き止まりの場合のみ引き返しを許可する。
 */
export function getNextStepOptions(
  board: BoardMap,
  currentStationId: string,
  prevStationId: string | null
): string[] {
  const stationById = buildStationMap(board);
  const node = stationById.get(currentStationId);
  if (!node) return [];
  const forward = node.neighbors.filter((n) => n !== prevStationId);
  return forward.length > 0 ? forward : [...node.neighbors];
}

/**
 * 指定ステップ数でぴったり到達できる全駅とその移動経路を計算する（テスト・補助用）
 */
export function computeReachablePaths(
  board: BoardMap,
  startStationId: string,
  steps: number
): Record<string, string[]> {
  if (steps <= 0) {
    return { [startStationId]: [startStationId] };
  }
  const stationById = buildStationMap(board);
  const results: Record<string, string[]> = {};

  interface FrontierItem {
    stationId: string;
    prevId: string | null;
    path: string[];
  }

  let frontier: FrontierItem[] = [
    { stationId: startStationId, prevId: null, path: [startStationId] },
  ];

  for (let step = 0; step < steps; step++) {
    const nextMap = new Map<string, FrontierItem>();
    for (const item of frontier) {
      const node = stationById.get(item.stationId);
      if (!node) continue;
      const validNeighbors = node.neighbors.filter((n) => n !== item.prevId);
      const candidates = validNeighbors.length > 0 ? validNeighbors : node.neighbors;

      for (const nextId of candidates) {
        const key = `${nextId}|${item.stationId}`;
        if (!nextMap.has(key)) {
          nextMap.set(key, {
            stationId: nextId,
            prevId: item.stationId,
            path: [...item.path, nextId],
          });
        }
      }
    }
    frontier = Array.from(nextMap.values());
  }

  for (const item of frontier) {
    if (!results[item.stationId]) {
      results[item.stationId] = item.path;
    }
  }

  return results;
}

/**
 * 次の目的地を選ぶ（現在の駅や現在の目的地から一定以上離れた駅を優先）
 */
export function pickNextDestination(
  board: BoardMap,
  excludeIds: string[],
  rng: () => number = Math.random
): string {
  const referenceId = excludeIds[0] ?? board.startStationId;
  const distances = computeDistancesFrom(board, referenceId);

  const farCandidates = board.stations.filter(
    (s) => !excludeIds.includes(s.id) && (distances[s.id] ?? 0) >= 4
  );
  const pool =
    farCandidates.length > 0
      ? farCandidates
      : board.stations.filter((s) => !excludeIds.includes(s.id));

  const finalPool = pool.length > 0 ? pool : board.stations;
  return finalPool[Math.floor(rng() * finalPool.length)].id;
}

/**
 * ぶっとびカード用：目的地から2〜5マス圏内（なければランダム）へワープ先を選ぶ
 */
export function pickButtobiStation(
  board: BoardMap,
  currentStationId: string,
  destinationStationId: string,
  rng: () => number = Math.random
): string {
  const distances = computeDistancesFrom(board, destinationStationId);
  const nearGoal = board.stations.filter((s) => {
    const d = distances[s.id] ?? 0;
    return s.id !== currentStationId && s.id !== destinationStationId && d >= 2 && d <= 5;
  });
  const pool =
    nearGoal.length > 0
      ? nearGoal
      : board.stations.filter((s) => s.id !== currentStationId && s.id !== destinationStationId);
  const finalPool = pool.length > 0 ? pool : board.stations;
  return finalPool[Math.floor(rng() * finalPool.length)].id;
}
