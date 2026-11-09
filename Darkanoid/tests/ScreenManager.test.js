import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GameState } from '../js/GameState.js';
import { HighScoreStore } from '../js/HighScores.js';
import { ScreenManager } from '../js/ui/ScreenManager.js';

describe('ScreenManager & InitialsEntry', () => {
    let gameState;
    let highScores;
    let startGameSpy;
    let selectDiffSpy;
    let manager;

    beforeEach(() => {
        document.body.innerHTML = `<div id="screens" class="screens-layer"></div>`;
        const memoryMap = new Map();
        const mockStorage = {
            getItem: (k) => memoryMap.get(k) || null,
            setItem: (k, v) => memoryMap.set(k, v)
        };

        const gs = new GameState();
        gameState = gs;
        highScores = new HighScoreStore(mockStorage);
        startGameSpy = vi.fn(() => gs.setGameState('PLAYING'));
        selectDiffSpy = vi.fn((d) => gs.setDifficulty(d));

        manager = new ScreenManager({
            gameState: gs,
            highScores,
            controlDeck: { update: vi.fn() },
            onSelectDifficulty: selectDiffSpy,
            onStartGame: startGameSpy,
            onResumeGame: () => gs.setGameState('PLAYING'),
            onReturnToAttract: () => gs.setGameState('ATTRACT')
        });
    });

    afterEach(() => {
        manager?.destroy();
    });

    it('transitions ATTRACT -> SELECT -> PLAYING when pressing start and picking a mode', () => {
        expect(gameState.gameState).toBe('ATTRACT');
        expect(document.querySelector('[data-screen="ATTRACT"]').hidden).toBe(false);

        document.getElementById('start-button').click();
        expect(gameState.gameState).toBe('SELECT');
        expect(document.querySelector('[data-screen="SELECT"]').hidden).toBe(false);

        const fastBtn = document.querySelector('.difficulty-btn[data-diff="fast"]');
        fastBtn.click();
        expect(selectDiffSpy).toHaveBeenCalledWith('fast');
        expect(startGameSpy).toHaveBeenCalledWith('fast');
        expect(gameState.gameState).toBe('PLAYING');
    });

    it('auto-pauses on window blur during PLAYING and resumes on tap', () => {
        gameState.setGameState('PLAYING');
        window.dispatchEvent(new Event('blur'));
        expect(gameState.gameState).toBe('PAUSED');
        expect(document.querySelector('[data-screen="PAUSED"]').hidden).toBe(false);

        document.getElementById('resume-button').click();
        expect(gameState.gameState).toBe('PLAYING');
    });

    it('routes qualifying GAMEOVER score through INITIALS into HISCORES', () => {
        gameState.score = 900;
        gameState.setGameState('GAMEOVER');

        const nextBtn = document.getElementById('gameover-next-btn');
        expect(nextBtn.hidden).toBe(false);

        nextBtn.click();
        expect(gameState.gameState).toBe('INITIALS');

        // Type 'MAX' and press Enter
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'M' }));
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'A' }));
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'X' }));
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

        expect(gameState.gameState).toBe('HISCORES');
        expect(highScores.top(1)[0].initials).toBe('MAX');
        expect(highScores.top(1)[0].score).toBe(900);
    });
});
