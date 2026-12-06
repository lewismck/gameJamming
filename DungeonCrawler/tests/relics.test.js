import { describe, it, expect } from 'vitest';
import { BALANCE } from '../js/config/balance.js';
import { EV } from '../js/core/events.js';
import { Grid } from '../js/core/grid/Grid.js';
import { TILE } from '../js/core/grid/tiles.js';
import { GameState } from '../js/core/GameState.js';
import { Player } from '../js/core/entities/Player.js';
import { createEnemy } from '../js/core/entities/enemies/registry.js';
import { createRng } from '../js/core/rng.js';
import { RELICS, getRelic, rollRelicChoices, grantRelic, checkLevelUp } from '../js/core/relics.js';
import { resolveSword, resolveFireball } from '../js/core/rules/combat.js';
import { applyDamage } from '../js/core/rules/damage.js';
import { previewMove, applyMove } from '../js/core/rules/movement.js';
import { runEnvironment } from '../js/core/rules/environment.js';
import { runEnemy } from '../js/core/rules/enemyTurn.js';
import { newRun, nextDungeon } from '../js/core/rules/progression.js';
import { loadStats, recordRunResult } from '../js/app/storage.js';

function makeState() {
    const state = new GameState({ seed: 1, balance: BALANCE, rng: createRng(1) });
    state.grid = new Grid(7, 7);
    state.start = { x: 3, y: 6 };
    state.exit = { x: 3, y: 0 };
    state.player = new Player({ x: 3, y: 3, hp: 4, maxHp: 6, actions: 3, fireballCharges: 2 });
    return state;
}

function memStorage() {
    const map = new Map();
    return {
        getItem: (k) => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
    };
}

describe('relics & level-up progression', () => {
    it('queues relic picks at progressive XP thresholds and grants non-duplicate choices', () => {
        const state = makeState();
        const rng = createRng(99);
        const picks = rollRelicChoices(rng, ['luckyDie', 'keenBlade'], 3);
        expect(picks).toHaveLength(3);
        expect(picks.some((r) => r.id === 'luckyDie' || r.id === 'keenBlade')).toBe(false);

        state.player.xp = 75;
        const lvEvents = checkLevelUp(state);
        expect(state.player.level).toBe(2);
        expect(state.player.nextLevelXp).toBe(175);
        expect(state.pendingRelicPicks).toBe(1);
        expect(lvEvents.some((e) => e.type === EV.LEVEL_UP)).toBe(true);

        const gEvents = grantRelic(state, 'luckyDie');
        expect(state.player.hasRelic('luckyDie')).toBe(true);
        expect(state.pendingRelicPicks).toBe(0);
        expect(gEvents.some((e) => e.type === EV.RELIC_GAINED)).toBe(true);

        // Next threshold requires +125 (total 300) after crossing 175
        state.player.xp = 175;
        checkLevelUp(state);
        expect(state.player.level).toBe(3);
        expect(state.player.nextLevelXp).toBe(300);

        state.player.xp = 300;
        checkLevelUp(state);
        expect(state.player.level).toBe(4);
        expect(state.player.nextLevelXp).toBe(450);

        expect(RELICS).toHaveLength(9);
        expect(getRelic('luckyDie').desc.startsWith('Roll with advantage!')).toBe(true);
        for (const r of RELICS) {
            expect(r.desc.length).toBeGreaterThan(20);
        }
    });

    it('heavyPommel knocks back on sword hits with +1 bonus wall slam', () => {
        const state = makeState();
        grantRelic(state, 'heavyPommel');
        state.grid.set(3, 1, TILE.WALL);
        const slime = createEnemy(1, 'slime', 3, 2, BALANCE); // 3 HP
        state.enemies.push(slime);

        const fixedRng = { int: () => 5 }; // roll 6 -> 1 dmg sword + 1 wall slam + 1 bonus = 3 total -> killed!
        const events = resolveSword(state, { x: 3, y: 2 }, fixedRng);
        expect(state.enemies).toHaveLength(0);
        expect(events.some((e) => e.type === EV.KILLED && e.by === 'slam')).toBe(true);
    });

    it('blastRune splashes fireball 1 dmg to orthogonal neighbours', () => {
        const state = makeState();
        grantRelic(state, 'blastRune');
        const main = createEnemy(1, 'slime', 3, 2, BALANCE); // 3 HP -> drops to 1
        const side = createEnemy(2, 'gremlin', 4, 2, BALANCE); // 2 HP -> drops to 1
        const diag = createEnemy(3, 'gremlin', 4, 1, BALANCE); // diagonal -> safe
        state.enemies.push(main, side, diag);

        resolveFireball(state, { x: 3, y: 2 });
        expect(main.hp).toBe(1);
        expect(side.hp).toBe(1);
        expect(diag.hp).toBe(2);
    });

    it('luckyDie rolls twice with advantage and keenBlade crits on 17-20', () => {
        const state = makeState();
        grantRelic(state, 'luckyDie');
        grantRelic(state, 'keenBlade');
        const slime = createEnemy(1, 'slime', 3, 2, BALANCE);
        state.enemies.push(slime);

        const rolls = [2, 16]; // roll 3 vs roll 17 (crit with keenBlade!)
        let idx = 0;
        const seqRng = { int: () => rolls[idx++] };
        const events = resolveSword(state, { x: 3, y: 2 }, seqRng);
        expect(events.find((e) => e.type === EV.ATTACK_ROLL)).toMatchObject({ roll: 17, damage: 3, crit: true });
        expect(state.player.actions).toBe(3); // +1 AP crit refund
    });

    it('swiftGreaves grants +1 AP on Turn 1 of every floor', () => {
        const state = newRun({ seed: 12, balance: BALANCE });
        grantRelic(state, 'swiftGreaves');
        nextDungeon(state);
        expect(state.player.actions).toBe(BALANCE.player.actions + 1);
    });

    it('vampiricEdge heals every 4 kills and cinderSiphon refunds fireball on fire kills', () => {
        const state = makeState();
        state.player.hp = 3;
        state.player.fireballCharges = 0;
        grantRelic(state, 'vampiricEdge');
        grantRelic(state, 'cinderSiphon');

        for (let i = 1; i <= 4; i++) {
            const e = createEnemy(i, 'gremlin', 5, 5, BALANCE);
            state.enemies.push(e);
            applyDamage(state, e, 2, i === 4 ? 'fireball' : 'sword');
        }
        expect(state.player.killCount).toBe(4);
        expect(state.player.hp).toBe(4);
        expect(state.player.fireballCharges).toBe(1);
    });

    it('slimeBoots ignores slime trail damage in movement preview, step, and environment', () => {
        const state = makeState();
        grantRelic(state, 'slimeBoots');
        state.grid.get(3, 2).slimeTurns = 3;

        const preview = previewMove(state, { x: 3, y: 2 });
        expect(preview.damage).toBe(0);

        applyMove(state, preview.path);
        expect(state.player.hp).toBe(4);

        runEnvironment(state);
        expect(state.player.hp).toBe(4);
    });

    it('spikedBuckler reflects 1 thorn damage to melee gremlins', () => {
        const state = makeState();
        grantRelic(state, 'spikedBuckler');
        const g = createEnemy(1, 'gremlin', 3, 2, BALANCE);
        state.enemies.push(g);

        runEnemy(state, g);
        expect(state.player.hp).toBe(3);
        expect(g.hp).toBe(1);
    });

    it('persists high scores safely in localStorage and flags new bests', () => {
        const store = memStorage();
        expect(loadStats(store)).toMatchObject({ bestFloor: 0, bestXp: 0, runsPlayed: 0 });

        const first = recordRunResult({ floor: 3, xp: 240, kills: 9, victory: false }, store);
        expect(first.isNewBestFloor).toBe(true);
        expect(first.isNewBestXp).toBe(true);
        expect(first.stats).toMatchObject({ bestFloor: 3, bestXp: 240, runsPlayed: 1, totalKills: 9 });

        const second = recordRunResult({ floor: 2, xp: 300, kills: 5, victory: true }, store);
        expect(second.isNewBestFloor).toBe(false);
        expect(second.isNewBestXp).toBe(true);
        expect(second.stats).toMatchObject({ bestFloor: 3, bestXp: 300, victories: 1, runsPlayed: 2 });
    });
});
