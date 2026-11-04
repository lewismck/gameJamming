// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { setupTestEnv, createCanvasContextMock } from './helpers/setupDom.js';

describe('Menus, Title/Attract Screen, Settings Overlay, CRT Toggle & Arcade Touch Deck (Step 6 & 6.1)', () => {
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

    it('renders the unboxed BULLET HECK logo, HI-SCORE readout, randomized pride flag sweep, and omits INSERT COIN / ticker clutter', () => {
        const titleEl = document.getElementById('messageTitle');
        const textEl = document.getElementById('messageText');

        titleScreen.renderTitleScreenOverlay(titleEl, textEl, {
            highScore: 98200,
            isTouch: false,
            newFlag: true,
            rng: () => 0, // First flag (PAN_COLORS)
        });

        expect(titleEl.textContent).toContain('BULLET');
        expect(titleEl.textContent).toContain('HECK');
        expect(titleEl.textContent).toContain('0098200');
        expect(titleEl.querySelector('.title-insert-coin')).toBeNull();
        expect(textEl.querySelector('.title-ticker')).toBeNull();

        const sweepFirst = titleEl.querySelector('.title-pride-sweep')?.getAttribute('style') || '';
        expect(sweepFirst).toContain('linear-gradient');

        // Re-render with a different RNG value to verify different pride flags are chosen on load
        titleScreen.renderTitleScreenOverlay(titleEl, textEl, {
            highScore: 98200,
            isTouch: true,
            newFlag: true,
            rng: () => 0.45, // Third flag (TRANS_PRIDE_COLORS)
        });
        const sweepSecond = titleEl.querySelector('.title-pride-sweep')?.getAttribute('style') || '';
        expect(sweepSecond).toContain('linear-gradient');
        expect(sweepSecond).not.toBe(sweepFirst);
    });

    it('consolidates Touch Controls and CRT FX inside the Settings overlay', () => {
        const messageOverlay = game.messageOverlay;
        const settingsOverlay = game.settingsOverlay;
        const settingsBtn = game.settingsButton;
        const closeSettingsBtn = game.closeSettingsButton;

        // Both toggles live inside #settingsOverlay, not #messageOverlay
        expect(settingsOverlay.querySelector('#toggleTouchButton')).not.toBeNull();
        expect(settingsOverlay.querySelector('#crtToggleButton')).not.toBeNull();
        expect(messageOverlay.querySelector('#toggleTouchButton')).toBeNull();
        expect(messageOverlay.querySelector('#crtToggleButton')).toBeNull();

        game.showStartScreen();
        expect(messageOverlay.style.display).toBe('flex');
        expect(settingsOverlay.style.display).toBe('none');

        settingsBtn.click();
        expect(settingsOverlay.style.display).toBe('flex');
        expect(messageOverlay.style.display).toBe('none');

        closeSettingsBtn.click();
        expect(settingsOverlay.style.display).toBe('none');
        expect(messageOverlay.style.display).toBe('flex');
        titleScreen.stopAttractMode();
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
        expect(textEl.querySelector('.gameover-mods-row')).toBeNull();

        // Active mods summary pips render inside #messageOverlay while #modChipsTray stays inside #gameContainer
        const activeMods = [
            { chip: { id: 'overclock', icon: '⚡', rarity: 'common' }, stacks: 2 },
            { chip: { id: 'wingman', icon: '🛸', rarity: 'rare' }, stacks: 1 },
        ];
        menus.renderGameOverMenu(titleEl, textEl, newHighEl, 18200, 2900, false, activeMods);

        const messageOverlay = document.getElementById('messageOverlay');
        const gameContainer = document.getElementById('gameContainer');
        const modChipsTray = document.getElementById('modChipsTray');
        const summaryPips = messageOverlay.querySelectorAll('.gameover-mods-row .mod-chip-pip');

        expect(summaryPips.length).toBe(2);
        expect(summaryPips[0].textContent).toBe('⚡x2');
        expect(summaryPips[1].textContent).toBe('🛸');
        expect(gameContainer.contains(modChipsTray)).toBe(true);
        expect(messageOverlay.contains(modChipsTray)).toBe(false);

        menus.stopScoreTally();
    });

    it('renders inline keycaps for keyboard instructions, omits redundant emoji pills for touch, and draws all 4 power-up icons', () => {
        const instructionsTextEl = document.getElementById('instructionsText');

        menus.renderInstructionsControls(instructionsTextEl, false);
        expect(instructionsTextEl.querySelectorAll('kbd.arcade-key').length).toBe(8);
        expect(instructionsTextEl.querySelector('.controls-glyph-row')).toBeNull();
        expect(instructionsTextEl.textContent).toContain('to Move');
        expect(instructionsTextEl.textContent).toContain('to Shoot');

        menus.renderInstructionsControls(instructionsTextEl, true);
        expect(instructionsTextEl.querySelector('.controls-glyph-row')).toBeNull();
        expect(instructionsTextEl.textContent).not.toContain('1P STICK');
        expect(instructionsTextEl.textContent).toContain('Touch Controls');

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
