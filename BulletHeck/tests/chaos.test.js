import { describe, it, expect } from 'vitest';
import { powerUpSpawnChance } from '../js/constants.js';

describe('Chaos Update Logic', () => {
    describe('Dynamic Power-Up Drop Chance', () => {
        it('calculates correct drop chance based on difficulty', () => {
            const calculateDropChance = (difficultyTimer) => {
                return Math.min(0.5, powerUpSpawnChance + (difficultyTimer / 15000));
            };

            // At difficulty 0
            expect(calculateDropChance(0)).toBe(powerUpSpawnChance); // 0.15

            // At difficulty 1500
            expect(calculateDropChance(1500)).toBeCloseTo(0.25);

            // At difficulty 3000
            expect(calculateDropChance(3000)).toBeCloseTo(0.35);

            // At difficulty 5250 (0.15 + 5250/15000 = 0.5)
            expect(calculateDropChance(5250)).toBeCloseTo(0.5);

            // At extreme difficulty (should cap at 0.5)
            expect(calculateDropChance(100000)).toBe(0.5);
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
