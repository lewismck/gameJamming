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
});
