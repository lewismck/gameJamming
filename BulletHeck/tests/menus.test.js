// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { setupTestEnv, createCanvasContextMock } from './helpers/setupDom.js';

describe('Menus, Title/Attract Screen, CRT Toggle & Arcade Touch Deck (Step 6)', () => {
    let titleScreen;
    let menus;
    let input;
    let game;

    beforeEach(async () => {
        setupTestEnv();
        game = await import('../js/game.js');
        titleScreen = await import('../js/ui/titleScreen.js');
        menus = await import('../js/ui/menus.js');
        input = await import('../js/input.js');
    });

    it('renders the animated BULLET HECK logo, HI-SCORE pill, and adaptive INSERT COIN / TAP START prompt', () => {
        const titleEl = document.getElementById('messageTitle');
        const textEl = document.getElementById('messageText');

        titleScreen.renderTitleScreenOverlay(titleEl, textEl, {
            highScore: 98200,
            isTouch: false,
            tipIndex: 0,
        });

        expect(titleEl.textContent).toContain('BULLET');
        expect(titleEl.textContent).toContain('HECK');
        expect(titleEl.textContent).toContain('0098200');
        expect(titleEl.textContent).toContain('INSERT COIN');
        expect(textEl.querySelector('.title-ticker')).not.toBeNull();

        titleScreen.renderTitleScreenOverlay(titleEl, textEl, {
            highScore: 98200,
            isTouch: true,
            tipIndex: 1,
        });
        expect(titleEl.textContent).toContain('TAP START TO PLAY');
    });

    it('steps and draws attract-mode drifting enemies without throwing', () => {
        const ctx = createCanvasContextMock();
        titleScreen.initAttractDrifters(400, 600);
        for (let i = 0; i < 30; i++) {
            titleScreen.stepAttractDrifters(400, 600);
        }
        expect(() => titleScreen.drawAttractDrifters(ctx, 400, 600)).not.toThrow();
    });

    it('defaults CRT FX to ON and persists toggle state to localStorage', () => {
        const crtBtn = document.getElementById('crtToggleButton');
        const container = document.getElementById('gameContainer');

        localStorage.removeItem(menus.CRT_STORAGE_KEY);
        expect(menus.isCrtEnabled()).toBe(true);

        menus.syncCrtDom(crtBtn);
        expect(container.classList.contains('crt-enabled')).toBe(true);
        expect(crtBtn.textContent).toBe('CRT FX: ON');

        // Toggle OFF
        const afterFirstToggle = menus.toggleCrt(crtBtn);
        expect(afterFirstToggle).toBe(false);
        expect(localStorage.getItem(menus.CRT_STORAGE_KEY)).toBe('off');
        expect(container.classList.contains('crt-enabled')).toBe(false);
        expect(crtBtn.textContent).toBe('CRT FX: OFF');

        // Toggle back ON
        const afterSecondToggle = menus.toggleCrt(crtBtn);
        expect(afterSecondToggle).toBe(true);
        expect(localStorage.getItem(menus.CRT_STORAGE_KEY)).toBe('on');
        expect(container.classList.contains('crt-enabled')).toBe(true);
        expect(crtBtn.textContent).toBe('CRT FX: ON');
    });

    it('renders Game Over screen with score readout, difficulty, and conditional NEW HIGH SCORE banner', () => {
        const titleEl = document.getElementById('messageTitle');
        const textEl = document.getElementById('messageText');
        const newHighEl = document.getElementById('newHighScoreMessage');

        menus.renderGameOverMenu(titleEl, textEl, newHighEl, 14500, 2400, true);
        expect(titleEl.textContent).toContain('GAME OVER');
        expect(textEl.textContent).toContain('14500');
        expect(textEl.textContent).toContain('2400');
        expect(newHighEl.style.display).toBe('block');

        menus.renderGameOverMenu(titleEl, textEl, newHighEl, 500, 300, false);
        expect(newHighEl.style.display).toBe('none');
        menus.stopScoreTally();
    });

    it('renders How to Play keycaps/joystick glyphs and draws all 4 power-up instruction icons', () => {
        const instructionsTextEl = document.getElementById('instructionsText');

        menus.renderInstructionsControls(instructionsTextEl, false);
        expect(instructionsTextEl.querySelectorAll('kbd.arcade-key').length).toBe(8);

        menus.renderInstructionsControls(instructionsTextEl, true);
        expect(instructionsTextEl.textContent).toContain('1P STICK');
        expect(instructionsTextEl.textContent).toContain('FIRE RING');

        expect(() => game.drawInstructionIcons()).not.toThrow();
    });

    it('draws the arcade control deck with ball-top joystick and neon fire ring in idle and active states', () => {
        input.movementTouch.active = false;
        input.shootingTouch.active = false;
        expect(() => input.drawTouchControlsOnTheirCanvas()).not.toThrow();

        const pos = input.getTouchControlPositions();
        input.movementTouch.active = true;
        input.movementTouch.baseX = pos.move.x;
        input.movementTouch.baseY = pos.move.y;
        input.movementTouch.x = pos.move.x + 22;
        input.movementTouch.y = pos.move.y - 18;

        input.shootingTouch.active = true;
        input.shootingTouch.baseX = pos.shoot.x;
        input.shootingTouch.baseY = pos.shoot.y;
        input.shootingTouch.x = pos.shoot.x - 15;
        input.shootingTouch.y = pos.shoot.y - 25;

        expect(() => input.drawTouchControlsOnTheirCanvas()).not.toThrow();
        input.movementTouch.active = false;
        input.shootingTouch.active = false;
    });
});
