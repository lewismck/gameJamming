import { describe, it, expect } from 'vitest';
import { BALANCE } from '../js/config/balance.js';
import { newRun, nextDungeon } from '../js/core/rules/progression.js';
import { getMoveTargets, previewMove, applyMove } from '../js/core/rules/movement.js';
import {
    getSwordTargets,
    getFireballTargets,
    resolveSword,
    resolveFireball,
} from '../js/core/rules/combat.js';
import { runEnvironment } from '../js/core/rules/environment.js';
import { runAllEnemies } from '../js/core/rules/enemyTurn.js';
import { EV } from '../js/core/events.js';

describe('headless simulation', () => {
    it('plays 200 seeded bot runs cleanly with invariants upheld', () => {
        for (let seed = 1; seed <= 200; seed++) {
            const state = newRun({ seed, balance: BALANCE });

            for (let turn = 0; turn < 30 && !state.over; turn++) {
                // Up to 3 actions per turn
                for (let step = 0; step < 5 && state.player.hasActions() && !state.over; step++) {
                    const swordTargets = getSwordTargets(state);
                    const fbTargets = state.player.fireballCharges > 0 ? getFireballTargets(state) : [];
                    const moveTargets = getMoveTargets(state);

                    let exited = false;
                    if (swordTargets.length > 0 && state.rng.chance(0.5)) {
                        resolveSword(state, state.rng.pick(swordTargets));
                    } else if (fbTargets.length > 0 && state.rng.chance(0.2)) {
                        resolveFireball(state, state.rng.pick(fbTargets));
                    } else if (moveTargets.length > 0) {
                        const dest = state.rng.pick(moveTargets);
                        const preview = previewMove(state, dest);
                        if (preview) {
                            const evs = applyMove(state, preview.path);
                            if (evs.some((e) => e.type === EV.EXIT_REACHED)) {
                                nextDungeon(state);
                                exited = true;
                            }
                        }
                    } else {
                        break;
                    }

                    expect(state.player.hp).toBeLessThanOrEqual(state.player.maxHp);
                    expect(state.player.hp).toBeGreaterThanOrEqual(0);
                    // No player/enemy overlap when alive and move completed
                    if (!state.over && !exited) {
                        expect(state.enemyAt(state.player.x, state.player.y)).toBeNull();
                    }
                    if (exited) break;
                }

                if (state.over) break;
                runEnvironment(state);
                if (state.over) break;
                runAllEnemies(state);
                if (!state.over) state.player.resetActions();
            }
        }
    });
});
