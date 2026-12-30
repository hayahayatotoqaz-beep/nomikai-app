import { LocateFixed, Maximize2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BoardMap, StationNode } from '../../data/maps';
import type { PlayerState, StepTransition, TurnPhase } from '../../engine/types';

interface RailwayBoardProps {
  board: BoardMap;
  players: PlayerState[];
  currentPlayerId: string;
  destinationStationId: string;
  distancesToGoal: Record<string, number>;
  phase: TurnPhase;
  remainingSteps: number;
  branchOptions: string[];
  stepTransition: StepTransition | null;
  isHopping: boolean;
  cameraZoomActive: boolean;
  onChooseBranch: (stationId: string) => void;
  currentTurn: number;
  totalTurns: number;
  isFever: boolean;
}

const HOP_DURATION_MS = 280;
const ZOOM_W = 640;
const ZOOM_H = 386;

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
  phase,
  remainingSteps,
  branchOptions,
  stepTransition,
  isHopping,
  cameraZoomActive,
  onChooseBranch,
  currentTurn,
  totalTurns,
  isFever,
}: RailwayBoardProps) {
  const [hoveredBranchId, setHoveredBranchId] = useState<string | null>(null);
  const [autoFollow, setAutoFollow] = useState(true);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const stationById = useMemo(
    () => new Map(board.stations.map((s) => [s.id, s])),
    [board.stations]
  );

  const currentPlayer = useMemo(
    () => players.find((p) => p.id === currentPlayerId) ?? players[0],
    [players, currentPlayerId]
  );

  const currentStation = stationById.get(currentPlayer.stationId);

  // アクティブプレイヤーの現在アニメーション座標（1マスずつポンと跳ねる補間）
  const [liveToken, setLiveToken] = useState<{ x: number; y: number; hop: number }>(() => ({
    x: currentStation?.x ?? board.viewBox.width / 2,
    y: currentStation?.y ?? board.viewBox.height / 2,
    hop: 0,
  }));

  const liveTokenRef = useRef(liveToken);
  liveTokenRef.current = liveToken;

  // stepTransition が変化するたびに 280ms かけて放物線ホップ補間
  useEffect(() => {
    if (!stepTransition) {
      if (currentStation) {
        const next = { x: currentStation.x, y: currentStation.y, hop: 0 };
        liveTokenRef.current = next;
        setLiveToken(next);
      }
      return;
    }

    const fromSt = stationById.get(stepTransition.fromId);
    const toSt = stationById.get(stepTransition.toId);
    if (!fromSt || !toSt) return;

    let rafId = 0;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / HOP_DURATION_MS);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const x = fromSt.x + (toSt.x - fromSt.x) * ease;
      const y = fromSt.y + (toSt.y - fromSt.y) * ease;
      const hop = Math.sin(t * Math.PI) * 28;
      const next = { x, y, hop };
      liveTokenRef.current = next;
      setLiveToken(next);

      if (t < 1) {
        rafId = requestAnimationFrame(animate);
      } else {
        const landed = { x: toSt.x, y: toSt.y, hop: 0 };
        liveTokenRef.current = landed;
        setLiveToken(landed);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [stepTransition?.stepKey, stepTransition?.fromId, stepTransition?.toId, stationById]);

  // ターン交代やぶっとびワープなど stepTransition 無しで位置が変わった場合に追随
  useEffect(() => {
    if (!isHopping && currentStation) {
      const next = { x: currentStation.x, y: currentStation.y, hop: 0 };
      liveTokenRef.current = next;
      setLiveToken(next);
    }
  }, [currentPlayer.id, currentPlayer.stationId, isHopping, currentStation]);

  // カメラの滑らかな追従（60fps rAF で SVG viewBox を直接補間）
  const cameraRef = useRef({
    x: 0,
    y: 0,
    w: board.viewBox.width,
    h: board.viewBox.height,
  });

  const shouldZoomFollow = autoFollow && cameraZoomActive;
  const shouldZoomRef = useRef(shouldZoomFollow);
  shouldZoomRef.current = shouldZoomFollow;

  useEffect(() => {
    let rafId = 0;
    const fullW = board.viewBox.width;
    const fullH = board.viewBox.height;

    const tick = () => {
      const cam = cameraRef.current;
      let targetX = 0;
      let targetY = 0;
      let targetW = fullW;
      let targetH = fullH;

      if (shouldZoomRef.current) {
        const focus = liveTokenRef.current;
        targetW = ZOOM_W;
        targetH = ZOOM_H;
        targetX = Math.max(0, Math.min(fullW - targetW, focus.x - targetW / 2));
        targetY = Math.max(0, Math.min(fullH - targetH, focus.y - targetH / 2 - 12));
      }

      const lerp = 0.14;
      cam.x += (targetX - cam.x) * lerp;
      cam.y += (targetY - cam.y) * lerp;
      cam.w += (targetW - cam.w) * lerp;
      cam.h += (targetH - cam.h) * lerp;

      if (svgRef.current) {
        svgRef.current.setAttribute(
          'viewBox',
          `${cam.x.toFixed(1)} ${cam.y.toFixed(1)} ${cam.w.toFixed(1)} ${cam.h.toFixed(1)}`
        );
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [board.viewBox.width, board.viewBox.height]);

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

  // 静止中プレイヤーを駅ごとにグループ化（アクティブプレイヤーは liveToken で別描画）
  const restingPlayersByStation = useMemo(() => {
    const map: Record<string, PlayerState[]> = {};
    for (const p of players) {
      if (p.id === currentPlayerId) continue;
      if (!map[p.stationId]) map[p.stationId] = [];
      map[p.stationId].push(p);
    }
    return map;
  }, [players, currentPlayerId]);

  const showBranches = phase === 'choose_branch' && !isHopping && branchOptions.length > 0;
  const minBranchDist = useMemo(() => {
    if (!showBranches) return 999;
    return Math.min(...branchOptions.map((id) => distancesToGoal[id] ?? 999));
  }, [showBranches, branchOptions, distancesToGoal]);

  // 吹き出しに表示する残りマス数（空中ホップ中は着地前の数値を表示し、着地と同時にカウントダウン！）
  const bubbleSteps = isHopping
    ? remainingSteps + 1
    : phase === 'stepping' || phase === 'choose_branch'
      ? remainingSteps
      : 0;

  const destStation = stationById.get(destinationStationId);

  return (
    <div className="board-wrapper">
      <div className="board-header-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span>🗺️ {board.name}</span>
          <span className="badge badge-yellow">
            ★ 目的地：{destStation?.name ?? ''}（{destStation?.localDrink ?? ''}）
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            id="btn-toggle-camera"
            type="button"
            className="icon-btn"
            onClick={() => setAutoFollow((v) => !v)}
            title="コマ移動時のカメラ追従ズームを切り替え"
          >
            {autoFollow ? <LocateFixed size={14} /> : <Maximize2 size={14} />}
            <span>{autoFollow ? '追従カメラON' : '全体固定'}</span>
          </button>
          <span>
            {currentTurn} / {totalTurns} ターン
          </span>
          {isFever && <span className="badge badge-fever">🔥 終盤フィーバー 2倍！</span>}
        </div>
      </div>

      <svg
        ref={svgRef}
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

        {/* 分岐点：進める方向の線路を明るく発光ハイライト */}
        {showBranches && currentStation && (
          <g>
            {branchOptions.map((optionId) => {
              const target = stationById.get(optionId);
              if (!target) return null;
              const isHovered = hoveredBranchId === optionId;
              const isShortest = (distancesToGoal[optionId] ?? 999) === minBranchDist;
              return (
                <line
                  key={`branch-line-${optionId}`}
                  x1={currentStation.x}
                  y1={currentStation.y}
                  x2={target.x}
                  y2={target.y}
                  stroke={isHovered ? '#ff4d00' : isShortest ? '#ffd43b' : '#ff922b'}
                  strokeWidth={isHovered ? '13' : '10'}
                  strokeLinecap="round"
                  opacity="0.9"
                />
              );
            })}
          </g>
        )}

        {/* 駅ノード */}
        <g>
          {board.stations.map((station) => {
            const isGoal = station.id === destinationStationId;
            const isBranchOption = showBranches && branchOptions.includes(station.id);
            const dist = distancesToGoal[station.id];
            const isShortestBranch = isBranchOption && dist === minBranchDist;

            return (
              <g
                key={station.id}
                id={`station-${station.id}`}
                className={isBranchOption ? 'station-clickable' : undefined}
                onClick={() => {
                  if (isBranchOption) onChooseBranch(station.id);
                }}
                onMouseEnter={() => {
                  if (isBranchOption) setHoveredBranchId(station.id);
                }}
                onMouseLeave={() => setHoveredBranchId(null)}
              >
                {/* 分岐候補マスのパルス発光リング */}
                {isBranchOption && (
                  <circle
                    cx={station.x}
                    cy={station.y}
                    r={isGoal ? 31 : 26}
                    fill="none"
                    stroke={isShortestBranch ? '#ffd43b' : '#ff6b35'}
                    strokeWidth="6"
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
                  r={isGoal ? 17 : isBranchOption ? 18 : 14}
                  fill={getStationFill(station, isGoal)}
                  stroke={isBranchOption ? '#ffffff' : 'var(--color-border)'}
                  strokeWidth={isBranchOption ? '4' : '3'}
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

                {/* 駅名ラベル */}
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

                {/* 分岐候補の距離＆最短ヒントチップ */}
                {isBranchOption && (
                  <g style={{ pointerEvents: 'none' }}>
                    <rect
                      x={station.x - 35}
                      y={station.y - 42}
                      width="70"
                      height="20"
                      rx="10"
                      fill={isGoal ? '#e63946' : isShortestBranch ? '#ffd43b' : '#1f1b18'}
                      stroke="#1f1b18"
                      strokeWidth="1.8"
                    />
                    <text
                      x={station.x}
                      y={station.y - 28}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="900"
                      fill={isShortestBranch && !isGoal ? '#1f1b18' : '#ffffff'}
                    >
                      {isGoal ? '★到着！' : isShortestBranch ? `★あと${dist}` : `あと${dist}`}
                    </text>
                  </g>
                )}

                {/* 目的地フラッグ */}
                {isGoal && !isBranchOption && (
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

        {/* 分岐点：進める方向への大きなタップ可能矢印 */}
        {showBranches && currentStation && (
          <g>
            {branchOptions.map((optionId) => {
              const target = stationById.get(optionId);
              if (!target) return null;
              const dx = target.x - currentStation.x;
              const dy = target.y - currentStation.y;
              const distPx = Math.hypot(dx, dy) || 1;
              const offsetPx = Math.min(54, distPx * 0.48);
              const ax = currentStation.x + (dx / distPx) * offsetPx;
              const ay = currentStation.y + (dy / distPx) * offsetPx;
              const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
              const isShortest = (distancesToGoal[optionId] ?? 999) === minBranchDist;

              return (
                <g
                  key={`branch-arrow-${optionId}`}
                  id={`branch-arrow-${optionId}`}
                  className="branch-arrow-group"
                  transform={`translate(${ax}, ${ay})`}
                  onClick={() => onChooseBranch(optionId)}
                  onMouseEnter={() => setHoveredBranchId(optionId)}
                  onMouseLeave={() => setHoveredBranchId(null)}
                >
                  <g className="branch-arrow-pulse">
                    <g transform={`rotate(${angle})`}>
                      {/* タップしやすい大きめ矢印シェイプ */}
                      <polygon
                        points="-13,-12 16,0 -13,12 -6,0"
                        fill={isShortest ? '#ffd43b' : '#ff6b35'}
                        stroke="#1f1b18"
                        strokeWidth="3"
                        strokeLinejoin="round"
                      />
                    </g>
                  </g>
                </g>
              );
            })}
          </g>
        )}

        {/* 待機中の他プレイヤー電車コマ */}
        <g style={{ pointerEvents: 'none' }}>
          {Object.entries(restingPlayersByStation).map(([stationId, group]) => {
            const st = stationById.get(stationId);
            if (!st) return null;
            return group.map((player, idx) => {
              const angle = ((idx + 1) / (group.length + 1)) * Math.PI * 2;
              const radius = 17;
              const px = st.x + Math.cos(angle) * radius;
              const py = st.y + Math.sin(angle) * radius;

              return (
                <g key={player.id}>
                  <circle cx={px} cy={py} r="14.5" fill="#ffffff" />
                  <circle
                    cx={px}
                    cy={py}
                    r="12.5"
                    fill={player.colorHex}
                    stroke="#1f1b18"
                    strokeWidth="2.2"
                  />
                  <text x={px} y={py + 4.5} textAnchor="middle" fontSize="11.5">
                    {player.emoji}
                  </text>
                </g>
              );
            });
          })}
        </g>

        {/* アクティブプレイヤーの電車コマ（1マスずつ「ポン、ポン」跳ねながら移動！） */}
        <g style={{ pointerEvents: 'none' }}>
          {/* 地面の影（跳ねると小さくなる） */}
          <ellipse
            cx={liveToken.x}
            cy={liveToken.y + 11}
            rx={Math.max(8, 16 - liveToken.hop * 0.25)}
            ry={Math.max(3, 6 - liveToken.hop * 0.1)}
            fill="rgba(0, 0, 0, 0.25)"
          />

          {/* アクティブコマ本体 */}
          <g transform={`translate(${liveToken.x}, ${liveToken.y - 4 - liveToken.hop})`}>
            <circle cx="0" cy="0" r="22" fill="none" stroke="#ffd43b" strokeWidth="4" />
            <circle cx="0" cy="0" r="18.5" fill="#ffffff" />
            <circle
              cx="0"
              cy="0"
              r="16"
              fill={currentPlayer.colorHex}
              stroke="#1f1b18"
              strokeWidth="2.5"
            />
            <text x="0" y="5.5" textAnchor="middle" fontSize="15.5">
              {currentPlayer.emoji}
            </text>

            {/* 頭上の「あと〇マス」吹き出し */}
            {bubbleSteps > 0 && (
              <g className="step-bubble-pop" transform="translate(0, -42)">
                <rect
                  x="-42"
                  y="-16"
                  width="84"
                  height="26"
                  rx="13"
                  fill="#ffffff"
                  stroke="#1f1b18"
                  strokeWidth="2.8"
                />
                <polygon
                  points="-6,10 6,10 0,18"
                  fill="#ffffff"
                  stroke="#1f1b18"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                {/* 吹き出しのつなぎ目の線を消す白パッチ */}
                <rect x="-7" y="7" width="14" height="5" fill="#ffffff" />
                <text
                  x="0"
                  y="1.5"
                  textAnchor="middle"
                  fontSize="12.5"
                  fontWeight="900"
                  fill="#e63946"
                >
                  あと {bubbleSteps} マス
                </text>
              </g>
            )}
          </g>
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
