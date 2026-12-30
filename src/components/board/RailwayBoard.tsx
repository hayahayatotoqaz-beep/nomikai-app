import { useMemo, useState } from 'react';
import type { BoardMap, StationNode } from '../../data/maps';
import type { PlayerState } from '../../engine/types';

interface RailwayBoardProps {
  board: BoardMap;
  players: PlayerState[];
  currentPlayerId: string;
  destinationStationId: string;
  distancesToGoal: Record<string, number>;
  reachablePaths: Record<string, string[]>;
  onSelectStation: (stationId: string) => void;
  currentTurn: number;
  totalTurns: number;
  isFever: boolean;
}

function getStationFill(station: StationNode, isGoal: boolean): string {
  if (isGoal) return 'var(--station-goal)';
  switch (station.type) {
    case 'start':
      return 'var(--station-start)';
    case 'blue':
      return 'var(--station-blue)';
    case 'red':
      return 'var(--station-red)';
    case 'yellow':
      return 'var(--station-yellow)';
  }
}

export function RailwayBoard({
  board,
  players,
  currentPlayerId,
  destinationStationId,
  distancesToGoal,
  reachablePaths,
  onSelectStation,
  currentTurn,
  totalTurns,
  isFever,
}: RailwayBoardProps) {
  const [hoveredStationId, setHoveredStationId] = useState<string | null>(null);

  const stationById = useMemo(
    () => new Map(board.stations.map((s) => [s.id, s])),
    [board.stations]
  );

  // 無向エッジを重複排除して線路を描画
  const railEdges = useMemo(() => {
    const seen = new Set<string>();
    const edges: Array<{ from: StationNode; to: StationNode; key: string }> = [];
    for (const st of board.stations) {
      for (const nId of st.neighbors) {
        const pairKey = [st.id, nId].sort().join('--');
        if (seen.has(pairKey)) continue;
        const target = stationById.get(nId);
        if (target) {
          seen.add(pairKey);
          edges.push({ from: st, to: target, key: pairKey });
        }
      }
    }
    return edges;
  }, [board.stations, stationById]);

  // 駅ごとの滞在プレイヤーをグループ化（重ならないようにオフセット配置）
  const playersByStation = useMemo(() => {
    const map: Record<string, PlayerState[]> = {};
    for (const p of players) {
      if (!map[p.stationId]) map[p.stationId] = [];
      map[p.stationId].push(p);
    }
    return map;
  }, [players]);

  const highlightedPath = hoveredStationId ? reachablePaths[hoveredStationId] : undefined;
  const destStation = stationById.get(destinationStationId);
  const reachableIds = Object.keys(reachablePaths);

  return (
    <div className="board-wrapper">
      <div className="board-header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span>🗺️ {board.name}</span>
          <span className="badge badge-yellow">
            ★ 目的地：{destStation?.name ?? ''}（{destStation?.localDrink ?? ''}）
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>
            {currentTurn} / {totalTurns} ターン
          </span>
          {isFever && <span className="badge badge-fever">🔥 終盤フィーバー 2倍！</span>}
        </div>
      </div>

      <svg
        className="board-svg"
        viewBox={`0 0 ${board.viewBox.width} ${board.viewBox.height}`}
        role="img"
        aria-label={`${board.name}のすごろく路線図`}
      >
        {/* 背景マップ装飾 */}
        {board.backdrop === 'japan' ? (
          <g aria-hidden="true">
            <rect
              x="0"
              y="0"
              width={board.viewBox.width}
              height={board.viewBox.height}
              fill="var(--color-board-water)"
            />
            {/* スタイライズされた日本列島シルエット */}
            <path
              d="M780,35 Q875,20 910,95 Q890,155 815,170 Q760,150 755,95 Z"
              fill="var(--color-board-land)"
              stroke="var(--color-border-soft)"
              strokeWidth="3"
            />
            <path
              d="M735,120 Q805,170 775,280 Q715,395 625,440 Q515,445 435,435 Q310,415 225,380 Q245,320 345,325 Q450,245 550,210 Q645,140 735,120 Z"
              fill="var(--color-board-land)"
              stroke="var(--color-border-soft)"
              strokeWidth="3"
            />
            <path
              d="M245,435 Q340,425 385,480 Q320,515 235,495 Z"
              fill="var(--color-board-land)"
              stroke="var(--color-border-soft)"
              strokeWidth="3"
            />
            <path
              d="M125,355 Q210,355 215,465 Q195,555 125,555 Q110,465 125,355 Z"
              fill="var(--color-board-land)"
              stroke="var(--color-border-soft)"
              strokeWidth="3"
            />
            <ellipse
              cx="75"
              cy="508"
              rx="48"
              ry="32"
              fill="var(--color-board-land)"
              stroke="var(--color-border-soft)"
              strokeWidth="3"
            />
          </g>
        ) : (
          <g aria-hidden="true">
            <rect
              x="0"
              y="0"
              width={board.viewBox.width}
              height={board.viewBox.height}
              fill="var(--color-board-bg)"
            />
            <ellipse cx="480" cy="295" rx="435" ry="255" fill="var(--color-board-land)" opacity="0.72" />
            <ellipse cx="265" cy="295" rx="135" ry="125" fill="var(--color-board-water)" opacity="0.28" />
            <ellipse cx="690" cy="295" rx="135" ry="125" fill="var(--color-board-water)" opacity="0.28" />
          </g>
        )}

        {/* 線路（外枠＋枕木破線） */}
        <g>
          {railEdges.map((edge) => (
            <g key={edge.key}>
              <line
                x1={edge.from.x}
                y1={edge.from.y}
                x2={edge.to.x}
                y2={edge.to.y}
                stroke="var(--rail-track)"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <line
                x1={edge.from.x}
                y1={edge.from.y}
                x2={edge.to.x}
                y2={edge.to.y}
                stroke="var(--rail-tie)"
                strokeWidth="4"
                strokeDasharray="6 8"
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>

        {/* ホバー中の予想ルートをハイライト */}
        {highlightedPath && highlightedPath.length > 1 && (
          <polyline
            points={highlightedPath
              .map((id) => {
                const st = stationById.get(id);
                return st ? `${st.x},${st.y}` : '';
              })
              .join(' ')}
            fill="none"
            stroke="var(--rail-highlight)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.88"
          />
        )}

        {/* 駅ノード */}
        <g>
          {board.stations.map((station) => {
            const isGoal = station.id === destinationStationId;
            const isReachable = reachableIds.includes(station.id);
            const dist = distancesToGoal[station.id];

            return (
              <g
                key={station.id}
                id={`station-${station.id}`}
                className={isReachable ? 'station-clickable' : undefined}
                onClick={() => {
                  if (isReachable) onSelectStation(station.id);
                }}
                onMouseEnter={() => {
                  if (isReachable) setHoveredStationId(station.id);
                }}
                onMouseLeave={() => setHoveredStationId(null)}
              >
                {/* 到達可能マスのパルス強調リング */}
                {isReachable && (
                  <circle
                    cx={station.x}
                    cy={station.y}
                    r={isGoal ? 30 : 25}
                    fill="none"
                    stroke={isGoal ? '#ff4d00' : '#ff922b'}
                    strokeWidth="5"
                    className="station-pulse-ring"
                  />
                )}

                {/* 目的地のゴールド外枠 */}
                {isGoal && (
                  <circle
                    cx={station.x}
                    cy={station.y}
                    r="23"
                    fill="var(--station-goal-ring)"
                    stroke="var(--color-border)"
                    strokeWidth="3"
                  />
                )}

                {/* 駅本体 */}
                <circle
                  cx={station.x}
                  cy={station.y}
                  r={isGoal ? 17 : isReachable ? 17 : 14}
                  fill={getStationFill(station, isGoal)}
                  stroke="var(--color-border)"
                  strokeWidth="3"
                />

                {/* 駅記号 */}
                <text
                  x={station.x}
                  y={station.y + 5}
                  textAnchor="middle"
                  fontSize={isGoal ? '15' : '12'}
                  fontWeight="900"
                  fill={station.type === 'yellow' && !isGoal ? '#1f1b18' : '#ffffff'}
                  style={{ pointerEvents: 'none' }}
                >
                  {isGoal
                    ? '★'
                    : station.type === 'start'
                      ? 'S'
                      : station.type === 'blue'
                        ? '+'
                        : station.type === 'red'
                          ? '酒'
                          : '札'}
                </text>

                {/* 駅名ラベル（縁取り付きで視認性抜群） */}
                <text
                  x={station.x}
                  y={station.y + 32}
                  textAnchor="middle"
                  fontSize="12.5"
                  fontWeight="900"
                  fill="var(--color-ink)"
                  stroke="var(--color-surface)"
                  strokeWidth="4.5"
                  paintOrder="stroke"
                  style={{ pointerEvents: 'none' }}
                >
                  {station.name}
                </text>

                {/* 到達可能な駅には目的地までの距離チップを表示 */}
                {isReachable && (
                  <g style={{ pointerEvents: 'none' }}>
                    <rect
                      x={station.x - 28}
                      y={station.y - 38}
                      width="56"
                      height="19"
                      rx="9.5"
                      fill={isGoal ? '#e63946' : '#1f1b18'}
                    />
                    <text
                      x={station.x}
                      y={station.y - 25}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="900"
                      fill="#ffffff"
                    >
                      {isGoal ? '★到着！' : `あと${dist}マス`}
                    </text>
                  </g>
                )}

                {/* 目的地フラッグ（選択中でないときも常時わかりやすく表示） */}
                {isGoal && !isReachable && (
                  <g className="goal-float" style={{ pointerEvents: 'none' }}>
                    <rect
                      x={station.x - 32}
                      y={station.y - 45}
                      width="64"
                      height="21"
                      rx="10"
                      fill="#e63946"
                      stroke="#1f1b18"
                      strokeWidth="2"
                    />
                    <text
                      x={station.x}
                      y={station.y - 31}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="900"
                      fill="#ffffff"
                    >
                      ★目的地
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>

        {/* プレイヤー電車コマ */}
        <g style={{ pointerEvents: 'none' }}>
          {Object.entries(playersByStation).map(([stationId, group]) => {
            const st = stationById.get(stationId);
            if (!st) return null;
            return group.map((player, idx) => {
              const angle = (idx / Math.max(group.length, 1)) * Math.PI * 2 - Math.PI / 2;
              const radius = group.length === 1 ? 0 : 18;
              const px = st.x + Math.cos(angle) * radius;
              const py = st.y + Math.sin(angle) * radius - (group.length === 1 ? 4 : 0);
              const isCurrent = player.id === currentPlayerId;

              return (
                <g key={player.id}>
                  {isCurrent && (
                    <circle
                      cx={px}
                      cy={py}
                      r="22"
                      fill="none"
                      stroke="#ffd43b"
                      strokeWidth="4"
                    />
                  )}
                  <circle
                    cx={px}
                    cy={py}
                    r={isCurrent ? 18.5 : 15.5}
                    fill="#ffffff"
                  />
                  <circle
                    cx={px}
                    cy={py}
                    r={isCurrent ? 16 : 13}
                    fill={player.colorHex}
                    stroke="#1f1b18"
                    strokeWidth="2.5"
                  />
                  <text
                    x={px}
                    y={py + 5}
                    textAnchor="middle"
                    fontSize={isCurrent ? '15' : '12'}
                  >
                    {player.emoji}
                  </text>
                </g>
              );
            });
          })}
        </g>
      </svg>

      {/* 凡例バー */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          padding: '8px 14px',
          background: 'var(--color-surface)',
          borderTop: '2px solid var(--color-border)',
          fontSize: '0.76rem',
          fontWeight: 800,
        }}
      >
        <span className="badge badge-blue">＋ 青マス：pt獲得＆指名/休憩</span>
        <span className="badge badge-red">酒 赤マス：飲み＆お題チャレンジ</span>
        <span className="badge badge-yellow">札 黄マス：下位救済カード＆全員イベント</span>
      </div>
    </div>
  );
}
