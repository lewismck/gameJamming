import { describe, it, expect } from 'vitest';
import {
    DEFAULT_HIGH_SCORES,
    qualifies,
    insertScore,
    formatDifficultyTag,
    HighScoreStore
} from '../js/HighScores.js';

describe('HighScores', () => {
    it('correctly identifies qualifying scores and inserts in sorted top-10 order', () => {
        expect(qualifies(DEFAULT_HIGH_SCORES, 0)).toBe(false);
        expect(qualifies(DEFAULT_HIGH_SCORES, 10)).toBe(false); // Below 10th place (15)
        expect(qualifies(DEFAULT_HIGH_SCORES, 500)).toBe(true);

        const { entries, rank } = insertScore(DEFAULT_HIGH_SCORES, {
            initials: 'ace',
            score: 500,
            level: 4,
            difficulty: 'hardcore'
        });

        expect(entries.length).toBe(10);
        expect(rank).toBe(2);
        expect(entries[1].initials).toBe('ACE');
        expect(entries[1].score).toBe(500);
        expect(formatDifficultyTag(entries[1].difficulty)).toBe('HC');
    });

    it('falls back gracefully when localStorage is corrupted or unavailable', () => {
        const brokenStorage = {
            getItem: () => '{bad json',
            setItem: () => {
                throw new Error('QuotaExceededError');
            }
        };

        const store = new HighScoreStore(brokenStorage);
        expect(store.top(10).length).toBe(10);

        const res = store.record({
            initials: 'ZAP',
            score: 999,
            level: 6,
            difficulty: 'fast'
        });
        expect(res.rank).toBe(1);
        expect(store.top(1)[0].initials).toBe('ZAP');
        expect(store.getLastInitials()).toBe('ZAP');
    });
});
