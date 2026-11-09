import { describe, it, expect, beforeEach } from 'vitest';
import { GameState } from '../js/GameState.js';
import { Hud } from '../js/ui/Hud.js';

describe('Hud', () => {
    let gameState;

    beforeEach(() => {
        document.body.innerHTML = `
            <div id="hud">
                <span id="hud-score">000000</span>
                <span id="hud-stage">STAGE 01</span>
                <span id="hud-combo">x1</span>
                <div id="hud-lives"></div>
            </div>
        `;
        gameState = new GameState();
        new Hud(gameState);
    });

    it('renders zero-padded score, stage, and life pips reactively', () => {
        expect(document.getElementById('hud-score').textContent).toBe('000000');
        expect(document.getElementById('hud-stage').textContent).toBe('STAGE 01');
        expect(document.querySelectorAll('.hud-life-pip').length).toBe(3);

        gameState.addScore(420);
        gameState.levelUp();
        gameState.loseLife();

        expect(document.getElementById('hud-score').textContent).toBe('000420');
        expect(document.getElementById('hud-stage').textContent).toBe('STAGE 02');
        expect(document.querySelectorAll('.hud-life-pip').length).toBe(2);
    });

    it('displays combo badge only when combo >= 5', () => {
        const comboEl = document.getElementById('hud-combo');
        expect(comboEl.classList.contains('is-active')).toBe(false);

        for (let i = 0; i < 5; i++) {
            gameState.incrementCombo();
        }
        expect(comboEl.classList.contains('is-active')).toBe(true);
        expect(comboEl.textContent).toBe('x5');

        gameState.resetCombo();
        expect(comboEl.classList.contains('is-active')).toBe(false);
    });
});
