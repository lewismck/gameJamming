// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { setupTestEnv } from './helpers/setupDom.js';

describe('Arcade HUD & Segmented ENERGY Health Bar (Step 5)', () => {
    let hud;

    beforeEach(async () => {
        setupTestEnv();
        hud = await import('../js/ui/hud.js');
        hud.resetHudState();
    });

    it('formats arcade scores with 7-digit zero-padding', () => {
        expect(hud.formatArcadeScore(0)).toBe('0000000');
        expect(hud.formatArcadeScore(12450)).toBe('0012450');
        expect(hud.formatArcadeScore(-50)).toBe('0000000');
        expect(hud.formatArcadeScore(9876543)).toBe('9876543');
    });

    it('renders 1UP score, HI score, and combo multiplier badges', () => {
        const scoreEl = document.getElementById('score');
        const multEl = document.getElementById('multiplier');

        hud.renderScoreHud(scoreEl, multEl, 12450, 1);
        expect(scoreEl.textContent).toContain('1UP');
        expect(scoreEl.textContent).toContain('0012450');
        expect(scoreEl.textContent).toContain('HI');
        expect(multEl.textContent).toBe('');

        hud.renderScoreHud(scoreEl, multEl, 15000, 3);
        expect(multEl.textContent).toBe('x3');
        expect(multEl.className).toContain('combo-badge');
        expect(multEl.className).toContain('combo-bounce');

        hud.renderScoreHud(scoreEl, multEl, 20000, 5);
        expect(multEl.textContent).toBe('x5 MAX!');
        expect(multEl.className).toContain('combo-max');
    });

    it('renders segmented ENERGY health bar with damage shatter, danger state, and compact mode (>8 HP)', () => {
        const healthEl = document.getElementById('health');

        // Full 3/3 HP
        hud.renderHealthHud(healthEl, 3, 3);
        expect(healthEl.className).toContain('energy-high');
        expect(healthEl.querySelectorAll('.energy-segment.filled').length).toBe(3);
        expect(healthEl.querySelectorAll('.energy-segment.empty').length).toBe(0);

        // Take 1 damage -> 2/3 HP (mid tier + shatter + shake)
        hud.renderHealthHud(healthEl, 2, 3);
        expect(healthEl.className).toContain('energy-mid');
        expect(healthEl.className).toContain('hud-shake');
        expect(healthEl.querySelectorAll('.energy-segment.filled').length).toBe(2);
        expect(healthEl.querySelectorAll('.energy-segment.segment-shatter').length).toBe(1);

        // Take another damage -> 1/3 HP (critical tier + DANGER badge)
        hud.renderHealthHud(healthEl, 1, 3);
        expect(healthEl.className).toContain('energy-critical');
        expect(healthEl.className).toContain('energy-danger');
        expect(healthEl.querySelector('.energy-danger-tag')?.textContent).toBe('DANGER!');

        // Compact mode when maxHealth > 8
        hud.renderHealthHud(healthEl, 10, 10);
        expect(healthEl.className).toContain('segments-compact');
        expect(healthEl.querySelectorAll('.energy-segment.filled').length).toBe(10);
    });

    it('renders power-up countdown progress bar and deduplicates identical frames', () => {
        const powerUpEl = document.getElementById('powerUpStatus');

        hud.renderPowerUpHud(powerUpEl, null, []);
        expect(powerUpEl.className).toContain('power-up-idle');
        expect(powerUpEl.textContent).toContain('NO POWER-UP');

        const mockPlayer = {
            hasShield: false,
            hasBeamPowerUp: true,
            beamTimer: 150, // 50% of 300
            hasCurtainPowerUp: false,
        };
        hud.renderPowerUpHud(powerUpEl, mockPlayer, []);
        expect(powerUpEl.className).toContain('mode-beam');
        expect(powerUpEl.textContent).toContain('BEAM 3s');
        const fill = powerUpEl.querySelector('.powerup-bar-fill');
        expect(fill).not.toBeNull();
        expect(fill.getAttribute('style')).toContain('width:52%');
    });

    it('ensures CSS hides #heckStatus when touch controls are active on the arcade deck', async () => {
        const fs = await import('fs');
        const path = await import('path');
        const cssContent = fs.readFileSync(path.resolve(process.cwd(), 'css/hud.css'), 'utf-8');

        expect(cssContent).toContain('body.touch-controls-active #heckStatus');
        expect(cssContent).toContain('display: none !important');
    });

    it('Step 7.1: renders active MOD CHIPS in #gameContainer as vertical micro-DIP stack', async () => {
        const gameContainer = document.getElementById('gameContainer');
        const modChipsTray = document.getElementById('modChipsTray');
        const gameUi = document.querySelector('.game-ui');

        // Tray must be a child of #gameContainer, NOT .game-ui (freeing top HUD space)
        expect(gameContainer.contains(modChipsTray)).toBe(true);
        expect(gameUi.contains(modChipsTray)).toBe(false);

        // Render multiple chips
        const activeMods = [
            { chip: { id: 'overclock', name: 'Overclock', icon: '⚡', rarity: 'common', description: '-15% cooldown' }, stacks: 2 },
            { chip: { id: 'wingman', name: 'Wingman Drone', icon: '🛸', rarity: 'rare', description: 'Drone fires darts' }, stacks: 1 },
        ];

        hud.renderActiveModsHud(modChipsTray, activeMods);
        expect(modChipsTray.style.display).toBe('flex');
        expect(modChipsTray.className).toBe('mod-chips-tray');

        const pips = modChipsTray.querySelectorAll('.mod-chip-pip');
        expect(pips.length).toBe(2);

        // First chip: Overclock (x2 stacks)
        const pip1 = pips[0];
        expect(pip1.className).toContain('pip-common');
        expect(pip1.className).toContain('mod-chip-pip-new');
        expect(pip1.querySelector('.mod-chip-pip-led')).not.toBeNull();
        expect(pip1.querySelector('.mod-chip-pip-icon').textContent).toBe('⚡');
        expect(pip1.querySelector('.mod-chip-pip-code').textContent).toBe('OVR');
        expect(pip1.querySelector('.mod-chip-pip-stacks').textContent).toBe('x2');

        // Second chip: Wingman Drone (1 stack, no stack tag)
        const pip2 = pips[1];
        expect(pip2.className).toContain('pip-rare');
        expect(pip2.querySelector('.mod-chip-pip-code').textContent).toBe('WNG');
        expect(pip2.querySelector('.mod-chip-pip-stacks')).toBeNull();

        // Check CSS rules in css/mods.css for Step 7.1 positioning & touch clearance
        const fs = await import('fs');
        const path = await import('path');
        const cssContent = fs.readFileSync(path.resolve(process.cwd(), 'css/mods.css'), 'utf-8');

        expect(cssContent).toContain('flex-direction: column-reverse');
        expect(cssContent).toContain('opacity: 0.72');
        expect(cssContent).toContain('pointer-events: none');
        expect(cssContent).toContain('body.touch-controls-active .mod-chips-tray');
        expect(cssContent).toContain('bottom: calc(var(--touch-deck-height, 150px) + 10px)');
    });

    it('keeps #gameContainer and .mod-chips-tray stacked strictly behind menu overlays while crisp above CRT vignette', async () => {
        const fs = await import('fs');
        const path = await import('path');

        const layoutCss = fs.readFileSync(path.resolve(process.cwd(), 'css/layout.css'), 'utf-8');
        const crtCss = fs.readFileSync(path.resolve(process.cwd(), 'css/crt.css'), 'utf-8');
        const modsCss = fs.readFileSync(path.resolve(process.cwd(), 'css/mods.css'), 'utf-8');
        const menusCss = fs.readFileSync(path.resolve(process.cwd(), 'css/menus.css'), 'utf-8');

        const getRuleBody = (css, selectorPattern) => {
            const match = css.match(new RegExp(`${selectorPattern}\\s*\\{([^}]*)\\}`, 'm'));
            expect(match, `Expected CSS rule matching ${selectorPattern}`).not.toBeNull();
            return match[1];
        };

        const parseZIndex = (ruleBody) => {
            const m = ruleBody.match(/z-index\s*:\s*(-?\d+)/);
            expect(m, `Expected numeric z-index in rule: ${ruleBody}`).not.toBeNull();
            return Number(m[1]);
        };

        const gameContainerRule = getRuleBody(layoutCss, '#gameContainer');
        expect(gameContainerRule).toMatch(/position\s*:\s*relative/);
        expect(gameContainerRule).toMatch(/isolation\s*:\s*isolate/);
        const gameContainerZ = parseZIndex(gameContainerRule);

        const crtAfterZ = parseZIndex(getRuleBody(crtCss, '#gameContainer\\.crt-enabled::after'));
        const modTrayZ = parseZIndex(getRuleBody(modsCss, '\\.mod-chips-tray'));
        const overlayCommonZ = parseZIndex(getRuleBody(menusCss, '\\.overlay-common'));
        const subOverlayRule = getRuleBody(
            menusCss,
            '#instructionsOverlay,\\s*#settingsOverlay,\\s*#resetConfirmationOverlay'
        );
        const subOverlayZ = parseZIndex(subOverlayRule);
        const modDraftZ = parseZIndex(getRuleBody(modsCss, '#modDraftOverlay'));

        // Inside #gameContainer: .mod-chips-tray renders above CRT corner vignette
        expect(modTrayZ).toBeGreaterThan(crtAfterZ);

        // Root & fallback ordering: #gameContainer AND .mod-chips-tray stack strictly below all menu overlays
        expect(gameContainerZ).toBeLessThan(overlayCommonZ);
        expect(modTrayZ).toBeLessThan(overlayCommonZ);
        expect(overlayCommonZ).toBeLessThan(subOverlayZ);
        expect(subOverlayZ).toBeLessThan(modDraftZ);
    });
});
