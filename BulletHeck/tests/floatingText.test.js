// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { setupTestEnv, createCanvasContextMock } from './helpers/setupDom.js';

describe('Floating Score Popups, Combo Callouts & Boss Presentation (Step 7)', () => {
    let events;
    let floatingText;
    let bossBanner;
    let bossHealthBar;
    let vignette;

    beforeEach(async () => {
        setupTestEnv();
        await import('../js/game.js');
        events = await import('../js/events.js');
        floatingText = await import('../js/render/fx/floatingText.js');
        bossBanner = await import('../js/render/fx/bossBanner.js');
        bossHealthBar = await import('../js/render/fx/bossHealthBar.js');
        vignette = await import('../js/render/fx/vignette.js');

        floatingText.clearFloatingTexts();
        bossBanner.clearBossBanner();
        bossHealthBar.clearBossHealthBar();
        vignette.clearDamageVignette();
    });

    it('spawns score popups on enemy:killed, combo callouts on combo:changed, and pickup callouts on powerup:collected', () => {
        const ctx = createCanvasContextMock();

        events.emit('enemy:killed', { x: 180, y: 220, type: 'default', points: 100 });
        let active = floatingText.getActiveFloatingTexts();
        expect(active.some(item => item.text === '+100')).toBe(true);

        events.emit('combo:changed', { multiplier: 2, kills: 5 });
        events.emit('combo:changed', { multiplier: 3, kills: 10 });
        events.emit('combo:changed', { multiplier: 4, kills: 15 });
        events.emit('combo:changed', { multiplier: 5, kills: 20 });

        active = floatingText.getActiveFloatingTexts();
        const texts = active.map(i => i.text);
        expect(texts).toContain('x2 COMBO!');
        expect(texts).toContain('x3 RADICAL!');
        expect(texts).toContain('x4 TUBULAR!');
        expect(texts).toContain('x5 MAXIMUM HECK!');

        events.emit('powerup:collected', { type: 'curtainShot', x: 120, y: 300, hasOmniFire: false });
        events.emit('powerup:collected', { type: 'curtainShot', x: 120, y: 300, hasOmniFire: true });
        events.emit('powerup:collected', { type: 'shield', x: 120, y: 300 });
        events.emit('powerup:collected', { type: 'beamWeapon', x: 120, y: 300 });
        events.emit('powerup:collected', { type: 'healthBoost', x: 120, y: 300 });

        const afterPickups = floatingText.getActiveFloatingTexts().map(i => i.text);
        expect(afterPickups).toContain('PRIDE POWER!');
        expect(afterPickups).toContain('OMNI-FIRE!!');
        expect(afterPickups).toContain('SHIELD UP!');
        expect(afterPickups).toContain('BEAM ME UP!');
        expect(afterPickups).toContain('+1 ENERGY!');

        floatingText.updateFloatingTexts(1);
        expect(() => floatingText.drawFloatingTexts(ctx)).not.toThrow();
    });

    it('caps pooled floating text items at MAX_FLOATING_ITEMS without leaking', () => {
        for (let i = 0; i < floatingText.MAX_FLOATING_ITEMS + 15; i++) {
            floatingText.spawnFloatingText({ text: `+${i * 10}`, x: 100, y: 100 });
        }
        expect(floatingText.getActiveFloatingTexts().length).toBe(floatingText.MAX_FLOATING_ITEMS);
    });

    it('triggers WARNING banner with parody boss names on boss:spawned and SECTOR CLEAR on boss:killed', () => {
        const ctx = createCanvasContextMock();
        const mockBoss = { active: true, type: 'boss', health: 100, maxHealth: 100 };

        events.emit('boss:spawned', { boss: mockBoss, index: 0 });
        expect(bossBanner.getBossBannerState().active).toBe(true);
        expect(bossBanner.getBossBannerState().mode).toBe('warning');
        expect(bossBanner.getBossBannerState().bossName).toBe('RIDLEE');
        expect(mockBoss.bossName).toBe('RIDLEE');

        for (let i = 0; i < 20; i++) {
            bossBanner.updateBossBanner(1);
            expect(() => bossBanner.drawBossBanner(ctx, 400, 600)).not.toThrow();
        }

        // Check parody name rotation
        expect(bossBanner.getBossNameForIndex(1)).toBe('RAD MAXX');
        expect(bossBanner.getBossNameForIndex(2)).toBe('THE BREAKFAST CLUBBER');
        expect(bossBanner.getBossNameForIndex(3)).toBe('DISCO INFERNO');
        expect(bossBanner.getBossNameForIndex(4)).toBe('THE NEVERENDING STORMY');
        expect(bossBanner.getBossNameForIndex(5)).toBe('GHOST BUSTA');

        events.emit('boss:killed', { boss: mockBoss, index: 1 });
        expect(bossBanner.getBossBannerState().active).toBe(true);
        expect(bossBanner.getBossBannerState().mode).toBe('clear');
        expect(() => bossBanner.drawBossBanner(ctx, 400, 600)).not.toThrow();
    });

    it('updates and draws the on-canvas Boss Health Bar with trailing ghost damage bar and phase flash', () => {
        const ctx = createCanvasContextMock();
        const mockBoss = { active: true, type: 'boss', health: 100, maxHealth: 100 };

        events.emit('boss:spawned', { boss: mockBoss, index: 3 });
        expect(bossHealthBar.getBossHealthBarState().bossName).toBe('DISCO INFERNO');

        // Deal damage to cross 66% threshold
        mockBoss.health = 50;
        events.emit('enemy:hit', { enemy: mockBoss });
        bossHealthBar.updateBossHealthBar([mockBoss], 1);

        const state = bossHealthBar.getBossHealthBarState();
        expect(state.ghostRatio).toBeGreaterThan(0.5);
        expect(state.phaseFlashTimer).toBeGreaterThan(0);
        expect(() => bossHealthBar.drawBossHealthBar(ctx, 400)).not.toThrow();

        events.emit('boss:killed', { boss: mockBoss, index: 4 });
        expect(bossHealthBar.getBossHealthBarState().boss).toBeNull();
    });

    it('pulses the radial edge vignette on player:hit and decays over time', () => {
        const ctx = createCanvasContextMock();
        expect(vignette.getDamageVignetteTimer()).toBe(0);

        events.emit('player:hit', { health: 2, maxHealth: 3 });
        expect(vignette.getDamageVignetteTimer()).toBeGreaterThan(0);
        expect(() => vignette.drawDamageVignette(ctx, 400, 600)).not.toThrow();

        vignette.updateDamageVignette(100);
        expect(vignette.getDamageVignetteTimer()).toBe(0);
    });
});
