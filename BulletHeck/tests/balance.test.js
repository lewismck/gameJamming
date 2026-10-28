/** @vitest-environment jsdom */
import { describe, it, expect, afterEach } from 'vitest';
import {
    BALANCE, getBalanceDefaults, resetBalance, setBalanceValue, applyTuneOverrides
} from '../js/balance.js';

afterEach(() => resetBalance());

describe('BALANCE tuning table', () => {
    it('defaults mirror the legacy constants (no behaviour change in Step 0)', async () => {
        const c = await import('../js/constants.js');
        expect(BALANCE.spawn.baseInterval).toBe(c.baseEnemySpawnInterval);
        expect(BALANCE.spawn.minInterval).toBe(c.minEnemySpawnInterval);
        expect(BALANCE.spawn.heavyChance).toBe(c.heavyEnemySpawnChance);
        expect(BALANCE.drops.baseChance).toBe(c.powerUpSpawnChance);
        expect(BALANCE.drops.shieldIntervalFrames).toBe(c.randomShieldSpawnInterval);
        expect(BALANCE.boss.firstAt).toBe(c.bossSpawnDifficultyThreshold);
        expect(BALANCE.player.bulletCooldown).toBe(c.playerBulletCooldown);
    });

    it('setBalanceValue only accepts existing leaf keys', () => {
        expect(setBalanceValue('player.maxSpeed', 9)).toBe(true);
        expect(BALANCE.player.maxSpeed).toBe(9);
        expect(setBalanceValue('player.nope', 1)).toBe(false);
        expect(setBalanceValue('player', 1)).toBe(false);
        expect(setBalanceValue('missing.section', 1)).toBe(false);
    });

    it('parses ?tune= overrides with numbers and booleans', () => {
        const applied = applyTuneOverrides('?tune=player.maxSpeed:7.5,drops.baseChance:0.1,bad.key:3');
        expect(applied).toEqual(['player.maxSpeed', 'drops.baseChance']);
        expect(BALANCE.player.maxSpeed).toBe(7.5);
        expect(BALANCE.drops.baseChance).toBe(0.1);
    });

    it('resetBalance restores defaults while keeping object identity', () => {
        const ref = BALANCE;
        BALANCE.player.maxSpeed = 99;
        resetBalance();
        expect(BALANCE).toBe(ref);
        expect(BALANCE.player).toEqual(getBalanceDefaults().player);
    });
});
