import { describe, it, expect } from 'vitest';
import { BALANCE } from '../js/config/balance.js';
import { EV } from '../js/core/events.js';
import { TILE } from '../js/core/grid/tiles.js';
import { generateBossArena, isExitReachable } from '../js/core/grid/dungeonGenerator.js';
import { createRng } from '../js/core/rng.js';
import { newRun, nextDungeon, isBossDepth } from '../js/core/rules/progression.js';
import { applyMove } from '../js/core/rules/movement.js';
import { applyDamage } from '../js/core/rules/damage.js';
import { resolveBash } from '../js/core/rules/combat.js';
import { runEnemy } from '../js/core/rules/enemyTurn.js';
import { runEnvironment } from '../js/core/rules/environment.js';

describe('Floor 5 Arch-Lich boss arena & AI', () => {
    it('identifies every 5th floor as boss depth and builds symmetrical Boss Arena', () => {
        expect(isBossDepth(0, BALANCE)).toBe(false);
        expect(isBossDepth(3, BALANCE)).toBe(false);
        expect(isBossDepth(4, BALANCE)).toBe(true); // Floor 5
        expect(isBossDepth(9, BALANCE)).toBe(true); // Floor 10

        const layout = generateBossArena(createRng(77), BALANCE);
        expect(layout.template).toBe('bossSanctum');
        expect(layout.start).toEqual({ x: 4, y: 10 });
        expect(layout.exit).toEqual({ x: 4, y: 0 });
        expect(isExitReachable(layout)).toBe(true);
        expect(layout.grid.tilesOfType(TILE.SPIKE_WALL)).toHaveLength(2);
        expect(layout.grid.tilesOfType(TILE.FIRE_PIT)).toHaveLength(2);
        expect(layout.grid.tilesOfType(TILE.CHEST)).toHaveLength(1);
    });

    it('seals exit on Boss Floor until Arch-Lich is slain, then emits EXIT_UNLOCKED', () => {
        const state = newRun({ seed: 11, balance: BALANCE, startDepth: 4 }); // Floor 5
        expect(state.exitLocked).toBe(true);
        expect(state.enemies).toHaveLength(1);
        const boss = state.enemies[0];
        expect(boss.type).toBe('archLich');
        expect(boss.isBoss).toBe(true);
        expect(boss.hp).toBe(BALANCE.enemies.archLich.hp);

        // Teleport next to exit and try to exit while boss lives
        state.player.x = 4;
        state.player.y = 1;
        const sealedEvents = applyMove(state, [{ x: 4, y: 0 }]);
        expect(sealedEvents.some((e) => e.type === EV.EXIT_REACHED)).toBe(false);
        expect(sealedEvents.some((e) => e.type === EV.NOTICE && e.text === 'SEALED!')).toBe(true);
        expect(state.exitLocked).toBe(true);

        // Slay boss -> exit unlocks cleanly!
        const killEvents = applyDamage(state, boss, 20, 'sword');
        expect(state.exitLocked).toBe(false);
        expect(state.bossesSlain).toBe(1);
        expect(killEvents.some((e) => e.type === EV.EXIT_UNLOCKED)).toBe(true);

        // Move back and step onto unlocked exit
        state.player.x = 4;
        state.player.y = 1;
        state.player.resetActions();
        const exitEvents = applyMove(state, [{ x: 4, y: 0 }]);
        expect(exitEvents.some((e) => e.type === EV.EXIT_REACHED)).toBe(true);
    });

    it('executes 4-turn +/x cross-beam telegraph cycle, summons Gremlin, and supports friendly fire', () => {
        const state = newRun({ seed: 22, balance: BALANCE, startDepth: 4 });
        const boss = state.enemies[0];
        // Position boss & player cleanly away from pillars for deterministic ray tests
        boss.x = 4;
        boss.y = 4;
        boss.move = 0; // hold position to test exact + and x beam alignments
        state.player.x = 4;
        state.player.y = 8; // aligned south (+)

        // Step 0: Lock '+' rays
        const t0 = runEnemy(state, boss);
        expect(boss.bossTelegraph?.pattern).toBe('plus');
        expect(t0.some((e) => e.type === EV.TELEGRAPH_CHANGED)).toBe(true);
        expect(state.player.hp).toBe(4);

        // Step 1: Fire '+' beams (hits south -> player takes 2 dmg!) + summon Gremlin
        const t1 = runEnemy(state, boss);
        expect(boss.bossTelegraph).toBeNull();
        expect(state.player.hp).toBe(2);
        expect(t1.filter((e) => e.type === EV.BEAM).length).toBe(4);
        expect(t1.some((e) => e.type === EV.ENEMY_SPAWNED)).toBe(true);
        expect(state.enemies.some((e) => e.type === 'gremlin')).toBe(true);

        // Move player to SE diagonal (6,6) -> test diagonal 'x' cycle!
        state.player.x = 6;
        state.player.y = 6;

        // Step 2: Lock 'x' diagonal rays
        const t2 = runEnemy(state, boss);
        expect(boss.bossTelegraph?.pattern).toBe('cross');
        expect(t2.some((e) => e.type === EV.BEAM)).toBe(false);

        // Step 3: Put Gremlin between boss (4,4) and player (6,6) at (5,5) -> friendly fire!
        const minion = state.enemies.find((e) => e.type === 'gremlin');
        minion.x = 5;
        minion.y = 5;
        const hpBefore = state.player.hp;
        const t3 = runEnemy(state, boss);
        expect(boss.bossTelegraph).toBeNull();
        expect(t3.filter((e) => e.type === EV.BEAM).length).toBe(4);
        expect(minion.hp).toBe(0); // Gremlin intercepted the diagonal beam!
        expect(state.player.hp).toBe(hpBefore); // Player shielded by friendly fire!
    });

    it('deals 3 burn damage (not instakill) to Arch-Lich from Fire Pits and scales Endless bosses', () => {
        const state = newRun({ seed: 33, balance: BALANCE, startDepth: 4 });
        const boss = state.enemies[0];
        // Put boss directly south of left Fire Pit (2, 5) at (2, 6), player at (2, 7)? (2,7) is a pillar!
        // Put player at (3, 5) and boss at (2, 5) via Shield Bash into pit at (2,5):
        boss.x = 3;
        boss.y = 5;
        state.player.x = 4;
        state.player.y = 5;

        const bashEvs = resolveBash(state, { x: 3, y: 5 });
        // 1 bash + 3 bossFireDamage = 4 dmg -> Boss survives with 6 HP and bounces out of fire pit
        expect(boss.hp).toBe(BALANCE.enemies.archLich.hp - 4);
        expect(boss.x).toBe(3);
        expect(boss.y).toBe(5);
        expect(bashEvs.some((e) => e.type === EV.FIRE_FLARE)).toBe(true);

        // Also test runEnvironment directly on boss standing on an isolated fire pit (deals 3)
        state.grid.set(4, 4, TILE.FIRE_PIT);
        boss.x = 4;
        boss.y = 4;
        runEnvironment(state);
        expect(boss.hp).toBe(BALANCE.enemies.archLich.hp - 7);

        // Endless Loop Floor 10 (dungeonsCleared 8 -> nextDungeon -> 9) grants +3 HP
        const endlessState = newRun({ seed: 44, balance: BALANCE, startDepth: 8 });
        nextDungeon(endlessState, 'vault'); // nextIsBoss skips vault modifier
        expect(endlessState.dungeonsCleared).toBe(9);
        expect(endlessState.exitLocked).toBe(true);
        expect(endlessState.enemies[0].hp).toBe(BALANCE.enemies.archLich.hp + BALANCE.boss.hpPerLoop);
    });
});
