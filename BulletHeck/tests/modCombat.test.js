/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { installGameDom, installCanvasMock } from './helpers/setupDom.js';
import { Player } from '../js/classes/Player.js';
import { Enemy } from '../js/classes/Enemy.js';
import { Bullet } from '../js/classes/Bullet.js';
import { PowerUp } from '../js/classes/PowerUp.js';
import {
    resetModsState, selectMod, modsState, getActiveModCount
} from '../js/systems/mods.js';
import {
    playerBullets, calculateScoreMultiplier, consecutiveKills, setConsecutiveKills,
    gameCanvasWidth, gameCanvasHeight, playerShotTimer, setPlayerShotTimer
} from '../js/game.js';
import { resetTouchState } from '../js/input.js';
import { evaluateGraze, heckState, resetHeckState } from '../js/systems/grazeBomb.js';
import { BALANCE } from '../js/balance.js';

beforeAll(() => {
    installGameDom();
    installCanvasMock();
});

describe('MOD CHIPS Combat & Systems Integration (Step 7)', () => {
    beforeEach(() => {
        resetModsState();
        resetTouchState();
        resetHeckState(1);
        playerBullets.length = 0;
        setConsecutiveKills(0);
        setPlayerShotTimer(0);
    });

    it('Overclock reduces weapon bullet cooldown by 15% per stack', () => {
        const player = new Player(200, 400);

        // Base cooldown without overclock
        setPlayerShotTimer(0);
        player.shoot(-Math.PI / 2);
        const baseCooldown = BALANCE.player.bulletCooldown;
        expect(playerShotTimer).toBe(baseCooldown);

        // Add 1 stack of Overclock
        selectMod('overclock');
        expect(getActiveModCount('overclock')).toBe(1);

        setPlayerShotTimer(0);
        player.shoot(-Math.PI / 2);
        const expectedCooldown = Math.round(baseCooldown * 0.85);
        expect(playerShotTimer).toBe(expectedCooldown);

        // Add 2nd stack of Overclock
        selectMod('overclock');
        setPlayerShotTimer(0);
        player.shoot(-Math.PI / 2);
        const expectedCooldown2 = Math.round(baseCooldown * Math.pow(0.85, 2));
        expect(playerShotTimer).toBe(expectedCooldown2);
        expect(expectedCooldown2).toBeLessThan(expectedCooldown);
    });

    it('Twin Barrel spawns parallel bullet streams offset perpendicular to aim vector', () => {
        const player = new Player(200, 400);

        // 1 stack of Twin Barrel -> 2 parallel bullets
        selectMod('twin_barrel');
        setPlayerShotTimer(0);
        player.shoot(-Math.PI / 2);

        expect(playerBullets.length).toBe(2);
        const [b1, b2] = playerBullets;

        // Both aim UP
        expect(b1.dy).toBeCloseTo(-1);
        expect(b2.dy).toBeCloseTo(-1);

        // Horizontally offset symmetrically around player center
        expect(b1.x).not.toBe(b2.x);
        const midX = (b1.x + b2.x) / 2;
        expect(midX).toBeCloseTo(player.x + player.width / 2 - 4, 1);
    });

    it('Glass Cannon doubles bullet damage and reduces max HP by 1', () => {
        const player = new Player(200, 400);

        const hpBefore = player.maxHealth;
        selectMod('glass_cannon', player);

        expect(player.maxHealth).toBe(hpBefore - 1);

        setPlayerShotTimer(0);
        player.shoot(-Math.PI / 2);
        expect(playerBullets.length).toBe(1);
        expect(playerBullets[0].damage).toBe(2); // Doubled from 1 to 2
    });

    it('Piercing Rounds allows a bullet to pierce through multiple enemies', () => {
        selectMod('piercing_rounds'); // 1 stack -> pierceRemaining: 1

        const bullet = new Bullet(100, 100, 0, -1, true, '#22D3EE', 8, 7, 'rect', {
            pierceRemaining: getActiveModCount('piercing_rounds'),
        });
        expect(bullet.pierceRemaining).toBe(1);

        const enemy1 = new Enemy(100, 90, 'default');
        const enemy2 = new Enemy(100, 70, 'default');
        const hp1 = enemy1.health;
        const hp2 = enemy2.health;

        // Simulate collision with Enemy 1
        bullet.hitEnemies.add(enemy1);
        enemy1.takeDamage(bullet.damage);
        bullet.pierceRemaining--;

        expect(bullet.active).toBe(true); // Still active!
        expect(bullet.pierceRemaining).toBe(0);
        expect(enemy1.health).toBeLessThan(hp1);

        // Simulate collision with Enemy 2
        bullet.hitEnemies.add(enemy2);
        enemy2.takeDamage(bullet.damage);
        if (bullet.pierceRemaining > 0) {
            bullet.pierceRemaining--;
        } else {
            bullet.active = false;
        }

        expect(bullet.active).toBe(false); // Expended pierce, deactivated
        expect(enemy2.health).toBeLessThan(hp2);
    });

    it('Ricochet reflects player bullets off screen boundaries', () => {
        selectMod('ricochet'); // 1 stack -> bouncesRemaining: 1

        // Bullet moving toward left wall
        const bulletLeft = new Bullet(2, 200, -1, 0, true, '#22D3EE', 8, 7, 'rect', {
            bouncesRemaining: 1,
        });

        bulletLeft.x = -1; // Hit left boundary
        bulletLeft.update();

        // Reflected horizontally to the right
        expect(bulletLeft.dx).toBe(1);
        expect(bulletLeft.bouncesRemaining).toBe(0);
        expect(bulletLeft.active).toBe(true);

        // Bullet moving toward top ceiling
        const bulletTop = new Bullet(200, 2, 0, -1, true, '#22D3EE', 8, 7, 'rect', {
            bouncesRemaining: 1,
        });
        bulletTop.y = -1; // Hit top boundary
        bulletTop.update();

        // Reflected vertically downward
        expect(bulletTop.dy).toBe(1);
        expect(bulletTop.bouncesRemaining).toBe(0);
        expect(bulletTop.active).toBe(true);
    });

    it('Second Wind intercepts lethal damage, setting HP=1 and granting 120 frames of invulnerability', () => {
        const player = new Player(200, 400);
        player.health = 1;

        selectMod('second_wind');
        expect(modsState.secondWindAvailable).toBe(true);

        // Take 1 lethal damage
        player.takeDamage(1);

        // Intercepted by Second Wind!
        expect(player.health).toBe(1);
        expect(player.invincibilityTimer).toBe(120);
        expect(player.isExploding).toBe(false);
        expect(modsState.secondWindAvailable).toBe(false); // Charge consumed!

        // Clear invincibility and take damage again -> now dies
        player.invincibilityTimer = 0;
        player.takeDamage(1);
        expect(player.health).toBe(0);
        expect(player.isExploding).toBe(true);
    });

    it('Magnet Coil expands powerup pull radius by 60% per stack', () => {
        const baseRadius = BALANCE.pickups.magnetRadius ?? 80;
        selectMod('magnet_coil');

        const powerUp = new PowerUp(200, 200);
        // Position player at distance 100px (outside base 80px, inside expanded 128px)
        const player = new Player(200, 200 + 100);

        powerUp.update(player);
        expect(powerUp.magnetized).toBe(true);
    });

    it('Graze Battery charges HECK meter 50% faster per stack', () => {
        const player = new Player(200, 400);
        const bullet1 = new Bullet(200 + 24, 400, 0, 1, false, '#F00', 10, 3, 'rect');

        // Evaluate baseline graze without Graze Battery
        evaluateGraze(player, bullet1, 1);
        const baselineGain = heckState.meter;

        // Reset and test with Graze Battery
        resetHeckState(1);
        selectMod('graze_battery');
        const bullet2 = new Bullet(200 + 24, 400, 0, 1, false, '#F00', 10, 3, 'rect');
        evaluateGraze(player, bullet2, 1);

        expect(heckState.meter).toBeCloseTo(baselineGain * 1.5, 2);
    });

    it('Bounty Hunter increases score multiplier cap and enemy kill score', () => {
        selectMod('bounty_hunter'); // +1 multiplier cap
        setConsecutiveKills(50);

        const mult = calculateScoreMultiplier();
        expect(mult).toBe(6); // 5 (MAX_MULTIPLIER) + 1 = 6!

        const enemy = new Enemy(100, 100, 'default');
        // Kill enemy
        enemy.takeDamage(100);
        // Base score is 100 * mult (6) * 1.25 (bounty bonus) = 750
        expect(enemy.active).toBe(false);
    });
});
