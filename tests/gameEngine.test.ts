import { describe, expect, it } from 'vitest';
import { BOARD_MAPS } from '../src/data/maps';
import { resolvePromptText, DEFAULT_PROMPTS } from '../src/data/prompts';
import { aggregateAwardBonuses, computeSecretAwards, rankPlayers } from '../src/engine/awards';
import { createInitialGameState, gameReducer, isFeverTurn } from '../src/engine/gameReducer';
import { computeDistancesFrom, computeReachablePaths } from '../src/engine/movement';
import type { GameSettings, SetupPlayerInput } from '../src/engine/types';

const BASE_SETTINGS: GameSettings = {
  mapId: 'izakaya-line',
  totalTurns: 6,
  intensity: 'normal',
  enabledGenres: ['classic', 'talk', 'imitate', 'confess', 'everyone'],
};

const BASE_PLAYERS: SetupPlayerInput[] = [
  { name: 'タロウ', colorId: 'red', colorHex: '#e63946', emoji: '🚂', drinkMode: 'normal' },
  { name: 'ハナコ', colorId: 'blue', colorHex: '#1d70b8', emoji: '🚄', drinkMode: 'nonalc' },
  { name: 'ケンジ', colorId: 'green', colorHex: '#1ea870', emoji: '🚃', drinkMode: 'light' },
];

describe('Map integrity', () => {
  it('all maps have symmetric neighbor links and full connectivity', () => {
    for (const board of BOARD_MAPS) {
      const byId = new Map(board.stations.map((s) => [s.id, s]));
      expect(byId.has(board.startStationId)).toBe(true);

      for (const station of board.stations) {
        expect(station.neighbors.length).toBeGreaterThan(0);
        for (const nId of station.neighbors) {
          const neighbor = byId.get(nId);
          expect(neighbor, `${board.id}: missing neighbor ${nId}`).toBeDefined();
          expect(
            neighbor!.neighbors.includes(station.id),
            `${board.id}: asymmetric link ${station.id} -> ${nId}`
          ).toBe(true);
        }
      }

      const distances = computeDistancesFrom(board, board.startStationId);
      expect(Object.keys(distances).length).toBe(board.stations.length);
    }
  });

  it('computes exact-step paths cleanly even for Shinkansen (18 steps)', () => {
    const board = BOARD_MAPS[0];
    const paths = computeReachablePaths(board, board.startStationId, 18);
    expect(Object.keys(paths).length).toBeGreaterThan(0);
    for (const [targetId, path] of Object.entries(paths)) {
      expect(path[0]).toBe(board.startStationId);
      expect(path[path.length - 1]).toBe(targetId);
      expect(path.length).toBe(19);
    }
  });
});

describe('Game engine core rules & comeback mechanics', () => {
  it('awards double points during fever turns (last 3 turns)', () => {
    expect(isFeverTurn(3, 6)).toBe(false);
    expect(isFeverTurn(4, 6)).toBe(true);
    expect(isFeverTurn(6, 6)).toBe(true);
  });

  it('adapts prompt text for light and nonalc players', () => {
    const p = DEFAULT_PROMPTS[0];
    expect(resolvePromptText(p, 'normal')).toBe(p.text);
    expect(resolvePromptText(p, 'nonalc')).toBe(p.nonAlcoholText);
  });

  it('steal card transfers points from top player to user', () => {
    const initial = createInitialGameState(BASE_SETTINGS, BASE_PLAYERS, () => 0.5);
    const rigged = {
      ...initial,
      players: initial.players.map((p, idx) =>
        idx === 0
          ? { ...p, points: 300, cards: ['steal' as const] }
          : idx === 1
            ? { ...p, points: 1000 }
            : p
      ),
    };

    const next = gameReducer(rigged, { type: 'USE_CARD', cardIndex: 0 }, () => 0.5);
    expect(next.players[1].points).toBe(800);
    expect(next.players[0].points).toBe(500);
    expect(next.players[0].cards.length).toBe(0);
  });

  it('swap card swaps points between lower player and a higher-ranked opponent', () => {
    const initial = createInitialGameState(BASE_SETTINGS, BASE_PLAYERS, () => 0.5);
    const rigged = {
      ...initial,
      players: initial.players.map((p, idx) =>
        idx === 0
          ? { ...p, points: 200, cards: ['swap' as const] }
          : idx === 1
            ? { ...p, points: 1500 }
            : { ...p, points: 200 }
      ),
    };

    const next = gameReducer(rigged, { type: 'USE_CARD', cardIndex: 0 }, () => 0);
    expect(next.players[0].points).toBe(1500);
    expect(next.players[1].points).toBe(200);
  });

  it('secret awards and MVP votes can overturn provisional rankings', () => {
    const initial = createInitialGameState(BASE_SETTINGS, BASE_PLAYERS, () => 0.5);
    const players = initial.players.map((p, idx) => {
      if (idx === 0) return { ...p, points: 900 };
      if (idx === 1)
        return {
          ...p,
          points: 600,
          stats: { ...p.stats, redLandings: 5, cardsUsed: 4, totalSteps: 30 },
        };
      return { ...p, points: 700 };
    });

    const before = rankPlayers(players);
    expect(before[0].player.id).toBe('p-1');

    const awards = computeSecretAwards(
      players,
      { 'p-1': 'p-2', 'p-3': 'p-2', 'p-2': 'p-3' },
      () => 0.2
    );
    const bonuses = aggregateAwardBonuses(awards);
    const after = rankPlayers(players, bonuses);

    expect(after[0].player.id).toBe('p-2');
    expect(after[0].points).toBeGreaterThan(before[0].points);
  });

  it('moves 1 step at a time, counts down remainingSteps, and pauses at junctions', () => {
    const initial = createInitialGameState(BASE_SETTINGS, BASE_PLAYERS, () => 0.5);
    // s00 has 3 neighbors (s15, s01, c01), so rolling 3 should pause immediately for branch choice
    const rolled = gameReducer(initial, { type: 'ROLL_DICE', forcedRolls: [3] }, () => 0.5);
    expect(rolled.phase).toBe('choose_branch');
    expect(rolled.remainingSteps).toBe(3);
    expect(rolled.branchOptions).toEqual(['s15', 's01', 'c01']);

    // Choose s01 (only 1 forward neighbor: s02) -> becomes stepping with 2 remaining
    const step1 = gameReducer(rolled, { type: 'CHOOSE_BRANCH', stationId: 's01' }, () => 0.5);
    expect(step1.players[0].stationId).toBe('s01');
    expect(step1.remainingSteps).toBe(2);
    expect(step1.phase).toBe('stepping');
    expect(step1.stepTransition?.fromId).toBe('s00');
    expect(step1.stepTransition?.toId).toBe('s01');

    // Auto step forward to s02 (which branches to s03 and c01) -> pauses at choose_branch with 1 remaining
    const step2 = gameReducer(step1, { type: 'STEP_FORWARD' }, () => 0.5);
    expect(step2.players[0].stationId).toBe('s02');
    expect(step2.remainingSteps).toBe(1);
    expect(step2.phase).toBe('choose_branch');
    expect(step2.branchOptions).toEqual(['s03', 'c01']);

    // Final branch choice to s03 -> 0 remaining, lands on station_event
    const step3 = gameReducer(step2, { type: 'CHOOSE_BRANCH', stationId: 's03' }, () => 0.5);
    expect(step3.players[0].stationId).toBe('s03');
    expect(step3.remainingSteps).toBe(0);
    expect(step3.phase).toBe('station_event');
    expect(step3.activeEvent).not.toBeNull();
  });
});
