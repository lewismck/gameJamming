/** @vitest-environment jsdom */
import { describe, it, expect, beforeAll } from 'vitest';
import { installGameDom, installCanvasMock } from './helpers/setupDom.js';

beforeAll(() => {
    installGameDom();
    installCanvasMock();
});

describe('Import Verification', () => {
    it('can import Enemy', async () => {
        const { Enemy } = await import('../js/classes/Enemy.js');
        expect(Enemy).toBeDefined();
    });

    it('can import Player', async () => {
        const { Player } = await import('../js/classes/Player.js');
        expect(Player).toBeDefined();
    });

    it('can import Bullet', async () => {
        const { Bullet } = await import('../js/classes/Bullet.js');
        expect(Bullet).toBeDefined();
    });

    it('can import input', async () => {
        const { initTouchControls } = await import('../js/input.js');
        expect(initTouchControls).toBeDefined();
    });

    it('can import playerBulletCooldown from game.js', async () => {
        const { playerBulletCooldown } = await import('../js/game.js');
        expect(playerBulletCooldown).toBeDefined();
    });

    it('can import screenFlashDuration from game.js', async () => {
        const { screenFlashDuration } = await import('../js/game.js');
        expect(screenFlashDuration).toBeDefined();
    });

    it('can import drawInstructionIcons from game.js', async () => {
        const { drawInstructionIcons } = await import('../js/game.js');
        expect(drawInstructionIcons).toBeDefined();
    });

    it('can import bossPatterns', async () => {
        const { initBossState, checkBossPhaseTransition, updateBoss, executeBossPattern } = await import('../js/systems/bossPatterns.js');
        expect(initBossState).toBeDefined();
        expect(checkBossPhaseTransition).toBeDefined();
        expect(updateBoss).toBeDefined();
        expect(executeBossPattern).toBeDefined();
    });

    it('can import grazeBomb system', async () => {
        const { heckState, resetHeckState, evaluateGraze, triggerHeckBomb } = await import('../js/systems/grazeBomb.js');
        expect(heckState).toBeDefined();
        expect(resetHeckState).toBeDefined();
        expect(evaluateGraze).toBeDefined();
        expect(triggerHeckBomb).toBeDefined();
    });
});
