/** @vitest-environment jsdom */
import { describe, it, expect, beforeAll } from 'vitest';
import { installGameDom, installCanvasMock } from './helpers/setupDom.js';

beforeAll(() => {
    installGameDom();
    installCanvasMock();
});

describe('Player I-Frames logic', () => {
    it('sets invincibilityTimer and prevents subsequent damage', async () => {
        const { initGame, setGameRunning, setGameOver } = await import('../js/game.js');
        const { Player } = await import('../js/classes/Player.js');
        
        initGame();
        setGameRunning(true);
        setGameOver(false);
        
        const player = new Player(100, 100);
        player.health = 3;
        player.invincibilityTimer = 0; // ensure no initial i-frames
        
        // Take 1 damage
        player.takeDamage(1);
        
        expect(player.health).toBe(2);
        expect(player.invincibilityTimer).toBe(60); // Check that i-frames are triggered
        
        // Take another damage while i-frames are active
        player.takeDamage(1);
        expect(player.health).toBe(2); // Health should not change
        
        // Fast forward the timer to 0
        player.invincibilityTimer = 0;
        
        // Take damage after i-frames expire
        player.takeDamage(1);
        expect(player.health).toBe(1);
        expect(player.invincibilityTimer).toBe(60); // Timer resets
    });
});
