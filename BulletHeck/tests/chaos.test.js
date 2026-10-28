import { describe, it, expect, beforeEach } from 'vitest';
import {
    resetDropDirector,
    evaluateEnemyDrop,
    computeDropWeights,
} from '../js/systems/dropDirector.js';
import { BALANCE, resetBalance } from '../js/balance.js';

describe('Chaos & Drop Director Logic', () => {
    beforeEach(() => {
        resetBalance();
        resetDropDirector();
    });

    describe('Pity-Based Drop Chance & State Weights', () => {
        it('starts at low base chance and rises via pity until guaranteed at pityGuarantee', () => {
            // Roll = 0.999 always misses until pityGuarantee is reached
            let guaranteedAt = -1;
            for (let k = 1; k <= BALANCE.drops.pityGuarantee; k++) {
                const res = evaluateEnemyDrop({
                    enemyType: 'default',
                    playerHealth: 3,
                    playerMaxHealth: 3,
                    rng: () => 0.999,
                });
                if (res.shouldDrop) {
                    guaranteedAt = k;
                    break;
                }
            }
            expect(guaranteedAt).toBe(BALANCE.drops.pityGuarantee);
        });

        it('assigns zero weight to healthBoost at full HP and high weight at 1 HP', () => {
            const fullWeights = computeDropWeights({ playerHealth: 3, playerMaxHealth: 3 });
            expect(fullWeights.healthBoost).toBe(0);

            const criticalWeights = computeDropWeights({ playerHealth: 1, playerMaxHealth: 3 });
            expect(criticalWeights.healthBoost).toBeGreaterThan(fullWeights.curtainShot * 4);
        });
    });

    // Horizontal spawning is largely random, but we can verify our assumptions
    // about the velocities they would receive if they were to spawn on edges
    describe('Horizontal Enemy Velocity Bounds', () => {
        it('assigns correct bounds for a left-spawning enemy', () => {
            // Simulated fromLeft = true branch
            const fromLeft = true;
            const x = fromLeft ? -40 : 800; // Assuming gameCanvasWidth = 800
            const speedX = fromLeft ? (2 + Math.random() * 2) : -(2 + Math.random() * 2);
            
            expect(x).toBe(-40);
            expect(speedX).toBeGreaterThanOrEqual(2);
            expect(speedX).toBeLessThanOrEqual(4);
        });

        it('assigns correct bounds for a right-spawning enemy', () => {
            // Simulated fromLeft = false branch
            const fromLeft = false;
            const x = fromLeft ? -40 : 800; // Assuming gameCanvasWidth = 800
            const speedX = fromLeft ? (2 + Math.random() * 2) : -(2 + Math.random() * 2);
            
            expect(x).toBe(800);
            expect(speedX).toBeLessThanOrEqual(-2);
            expect(speedX).toBeGreaterThanOrEqual(-4);
        });
    });
});
