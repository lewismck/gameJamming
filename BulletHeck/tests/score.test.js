import { describe, it, expect } from 'vitest';
import { calculateScoreMultiplier } from '../js/utils/score.js';

const mockThresholds = [
    { kills: 20, multiplier: 5 },
    { kills: 15, multiplier: 4 },
    { kills: 10, multiplier: 3 },
    { kills: 5, multiplier: 2 },
    { kills: 0, multiplier: 1 }
];

const MAX_MULTIPLIER = 5;

describe('Score Utilities', () => {
    it('returns default multiplier (1) for 0 kills', () => {
        expect(calculateScoreMultiplier(0, mockThresholds, MAX_MULTIPLIER)).toBe(1);
    });

    it('returns higher multiplier for meeting threshold', () => {
        expect(calculateScoreMultiplier(6, mockThresholds, MAX_MULTIPLIER)).toBe(2);
        expect(calculateScoreMultiplier(10, mockThresholds, MAX_MULTIPLIER)).toBe(3);
    });

    it('caps the multiplier at maxMultiplier', () => {
        // Assume threshold 20 gives 5, and max is 5
        expect(calculateScoreMultiplier(50, mockThresholds, MAX_MULTIPLIER)).toBe(5);
        
        // If max is lower than threshold payout
        expect(calculateScoreMultiplier(50, mockThresholds, 3)).toBe(3);
    });
});