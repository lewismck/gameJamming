import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GameState } from '../js/GameState.js';

describe('GameState', () => {
    let state;

    beforeEach(() => {
        state = new GameState();
    });

    it('initializes with default values', () => {
        expect(state.score).toBe(0);
        expect(state.lives).toBe(3);
        expect(state.combo).toBe(0);
        expect(state.level).toBe(1);
        expect(state.gameState).toBe('MENU');
    });

    it('emits stateUpdated on reset', () => {
        const spy = vi.fn();
        state.on('stateUpdated', spy);
        
        state.score = 100;
        state.reset();
        
        expect(state.score).toBe(0);
        expect(spy).toHaveBeenCalled();
    });

    it('handles combo scoring correctly', () => {
        state.handleBrickHit(1); // 1 hit
        expect(state.combo).toBe(1);
        expect(state.score).toBe(1);

        state.handleBrickHit(2); // +2 hits
        // First additional hit: combo becomes 2, score adds 2 (total 3)
        // Second additional hit: combo becomes 3, score adds 3 (total 6)
        expect(state.combo).toBe(3);
        expect(state.score).toBe(6);
    });

    it('resets combo', () => {
        state.incrementCombo();
        state.resetCombo();
        expect(state.combo).toBe(0);
    });

    it('handles life loss and game over', () => {
        const lifeSpy = vi.fn();
        const gameStateSpy = vi.fn();
        state.on('lifeLost', lifeSpy);
        state.on('gameStateChanged', gameStateSpy);

        state.loseLife();
        expect(state.lives).toBe(2);
        expect(lifeSpy).toHaveBeenCalledWith(2);
        expect(gameStateSpy).not.toHaveBeenCalled();

        state.loseLife();
        state.loseLife();
        
        expect(state.lives).toBe(0);
        expect(gameStateSpy).toHaveBeenCalledWith('GAMEOVER');
        expect(state.gameState).toBe('GAMEOVER');
    });

    it('levels up', () => {
        state.levelUp();
        expect(state.level).toBe(2);
    });
});
