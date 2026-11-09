import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GameState } from '../js/GameState.js';

describe('GameState', () => {
    let state;

    beforeEach(() => {
        state = new GameState();
    });

    it('initializes with default values including ATTRACT state and bestCombo', () => {
        expect(state.score).toBe(0);
        expect(state.lives).toBe(3);
        expect(state.combo).toBe(0);
        expect(state.bestCombo).toBe(0);
        expect(state.level).toBe(1);
        expect(state.gameState).toBe('ATTRACT');
    });

    it('emits stateUpdated on reset', () => {
        const spy = vi.fn();
        state.on('stateUpdated', spy);

        state.score = 100;
        state.reset();

        expect(state.score).toBe(0);
        expect(spy).toHaveBeenCalled();
    });

    it('handles combo scoring and tracks bestCombo across resets', () => {
        state.handleBrickHit(1);
        expect(state.combo).toBe(1);
        expect(state.bestCombo).toBe(1);
        expect(state.score).toBe(1);

        state.handleBrickHit(2);
        expect(state.combo).toBe(3);
        expect(state.bestCombo).toBe(3);
        expect(state.score).toBe(6);

        state.resetCombo();
        expect(state.combo).toBe(0);
        expect(state.bestCombo).toBe(3);
    });

    it('normalizes legacy MENU state to ATTRACT', () => {
        state.setGameState('MENU');
        expect(state.gameState).toBe('ATTRACT');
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
