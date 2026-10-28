/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach } from 'vitest';
import { installGameDom, installCanvasMock, createCanvasContextMock } from './helpers/setupDom.js';
import { clearSpriteCache, getSpriteCacheSize } from '../js/render/spriteCache.js';
import { getEnemyCharacterKind } from '../js/render/enemyArt.js';

describe('Enemies, Bosses, Enemy Bullets & Power-Up Art (Step 4)', () => {
    beforeEach(() => {
        installGameDom();
        installCanvasMock();
        clearSpriteCache();
    });

    it('maps enemy types/shapes to the 5 arcade characters and renders normal, telegraph, hit-flash, and damaged states', async () => {
        const { Enemy } = await import('../js/classes/Enemy.js');
        const ctx = createCanvasContextMock();

        const cubert = new Enemy(100, 100, 'default', 'square');
        expect(getEnemyCharacterKind(cubert)).toBe('cubert');

        const squiddo = new Enemy(100, 100, 'default', 'triangle');
        expect(getEnemyCharacterKind(squiddo)).toBe('squiddo');

        const saucy = new Enemy(100, 100, 'default', 'oblongRectangle');
        saucy.width = 60;
        saucy.height = 30;
        expect(getEnemyCharacterKind(saucy)).toBe('saucy');

        const wormo = new Enemy(100, 100, 'default', 'oblongRectangle');
        wormo.width = 30;
        wormo.height = 60;
        expect(getEnemyCharacterKind(wormo)).toBe('wormo');

        const bruiser = new Enemy(100, 100, 'heavy', 'square');
        bruiser.maxHealth = 9;
        expect(getEnemyCharacterKind(bruiser)).toBe('bruiser');

        [cubert, squiddo, saucy, wormo, bruiser].forEach(e => {
            expect(() => e.draw(ctx)).not.toThrow();
            // Telegraph state (< 20 frames before shot)
            e.shootTimer = 8;
            expect(() => e.draw(ctx)).not.toThrow();
            // White hit flash + squash reaction
            e.hitFlashTimer = 3;
            e.squashTimer = 6;
            expect(() => e.draw(ctx)).not.toThrow();
        });

        // Bruiser progressive damage states (cracked & missing plate)
        bruiser.hitFlashTimer = 0;
        bruiser.health = 5;
        expect(() => bruiser.draw(ctx)).not.toThrow();
        bruiser.health = 2;
        expect(() => bruiser.draw(ctx)).not.toThrow();

        expect(getSpriteCacheSize()).toBeGreaterThan(0);
    });

    it('renders all 3 boss variants across healthy, telegraph, hit-flash, and cracked states with 80x80 hitbox', async () => {
        const { Enemy } = await import('../js/classes/Enemy.js');
        const ctx = createCanvasContextMock();

        for (let v = 0; v < 3; v++) {
            const boss = new Enemy(200, 60, 'boss');
            expect(boss.width).toBe(80);
            expect(boss.height).toBe(80);
            boss.bossVariant = v;
            expect(() => boss.draw(ctx)).not.toThrow();

            boss.shootTimer = 10; // open mandible telegraph
            boss.health = boss.maxHealth * 0.25; // stage 2 cracks
            expect(() => boss.draw(ctx)).not.toThrow();

            boss.hitFlashTimer = 4;
            expect(() => boss.draw(ctx)).not.toThrow();
        }
    });

    it('renders warm enemy bullets (shard, heavy orb, boss star) and all 4 power-up capsules', async () => {
        const { Bullet } = await import('../js/classes/Bullet.js');
        const { PowerUp } = await import('../js/classes/PowerUp.js');
        const ctx = createCanvasContextMock();

        const shard = new Bullet(50, 50, 0, 1, false, '#FCA5A5', 10, 3, 'rect');
        const heavyOrb = new Bullet(50, 50, 0, 1, false, '#F87171', 16, 3, 'circle');
        const bossStar = new Bullet(50, 50, 0, 1, false, '#FACC15', 20, 3, 'circle');
        expect(heavyOrb.damage).toBe(2);

        [shard, heavyOrb, bossStar].forEach(b => {
            expect(() => b.draw(ctx)).not.toThrow();
        });

        ['curtainShot', 'healthBoost', 'shield', 'beamWeapon'].forEach(type => {
            const p = new PowerUp(80, 80, type);
            expect(p.width).toBe(20);
            expect(p.height).toBe(20);
            p.update();
            expect(() => p.draw(ctx)).not.toThrow();
        });
    });

    it('safely renders diver and sniper telegraphs without negative arc radius error when shootTimer is high', async () => {
        const { Enemy } = await import('../js/classes/Enemy.js');
        const ctx = createCanvasContextMock();

        const diver = new Enemy(100, 100, 'default', 'triangle', 'diver');
        diver.diveState = 'telegraph';
        diver.diveTimer = 24;
        diver.shootTimer = 999999;
        expect(() => diver.draw(ctx)).not.toThrow();

        const sniper = new Enemy(100, 100, 'default', 'oblongRectangle', 'sniper');
        sniper.sniperAimTimer = 24;
        sniper.shootTimer = 999999;
        expect(() => sniper.draw(ctx)).not.toThrow();
    });
});
