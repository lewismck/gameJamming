/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setupTestEnv } from './helpers/setupDom.js';
import { BALANCE, resetBalance } from '../js/balance.js';

describe('Step 1 — Analog Touch Stick Shaping & 360° Aim', () => {
    let input;
    let game;
    let Player;

    beforeEach(async () => {
        setupTestEnv();
        resetBalance();
        game = await import('../js/game.js');
        input = await import('../js/input.js');
        ({ Player } = await import('../js/classes/Player.js'));
        input.resetTouchState();
    });

    afterEach(() => {
        resetBalance();
        input.resetTouchState();
    });

    it('shapeStick returns zero vector inside the circular dead zone', () => {
        const radius = 40;
        const inside = radius * (BALANCE.touch.deadZone * 0.8);
        expect(input.shapeStick(0, 0, radius)).toEqual({ x: 0, y: 0, magnitude: 0 });
        expect(input.shapeStick(inside, 0, radius)).toEqual({ x: 0, y: 0, magnitude: 0 });
        expect(input.shapeStick(inside * 0.7, inside * 0.7, radius)).toEqual({ x: 0, y: 0, magnitude: 0 });
    });

    it('shapeStick applies non-linear response curve for fine control near center and clamps diagonals <= 1', () => {
        const radius = 40;
        const half = input.shapeStick(radius * 0.5, 0, radius);
        expect(half.magnitude).toBeGreaterThan(0);
        // With curve = 1.6 > 1, half deflection produces less than linear output for finer inner control
        const linearNormalized = (0.5 - BALANCE.touch.deadZone) / (1 - BALANCE.touch.deadZone);
        expect(half.magnitude).toBeLessThan(linearNormalized);
        expect(half.x).toBeCloseTo(half.magnitude, 5);
        expect(half.y).toBeCloseTo(0, 5);

        // Full diagonal drag must never exceed unit magnitude
        const fullDiag = input.shapeStick(radius * 2, -radius * 2, radius);
        expect(fullDiag.magnitude).toBeCloseTo(1, 5);
        expect(Math.hypot(fullDiag.x, fullDiag.y)).toBeCloseTo(1, 5);
    });

    it('allows smooth arbitrary-angle movement (not locked to 45° WASD diagonals) and 360° aiming', () => {
        game.initGame({ headless: true });
        if (!input.showTouchControls) input.toggleShowTouchControls();

        const angle = (23 * Math.PI) / 180; // 23 degrees — impossible with 8-way digital WASD
        const dist = 50;
        input.movementTouch.active = true;
        input.movementTouch.baseX = 80;
        input.movementTouch.baseY = 75;
        input.movementTouch.x = 80 + Math.cos(angle) * dist;
        input.movementTouch.y = 75 + Math.sin(angle) * dist;

        const aimAngle = (-62 * Math.PI) / 180; // -62 degrees — non-cardinal/non-45° aim
        input.shootingTouch.active = true;
        input.shootingTouch.baseX = 320;
        input.shootingTouch.baseY = 75;
        input.shootingTouch.x = 320 + Math.cos(aimAngle) * dist;
        input.shootingTouch.y = 75 + Math.sin(aimAngle) * dist;

        input.processTouchInput();
        expect(input.analogMove.active).toBe(true);
        expect(Math.atan2(input.analogMove.y, input.analogMove.x)).toBeCloseTo(angle, 4);
        expect(input.analogAim.active).toBe(true);
        expect(input.analogAim.angle).toBeCloseTo(aimAngle, 4);

        const p = new Player(200, 200);
        p.move();
        expect(Math.atan2(p.vy, p.vx)).toBeCloseTo(angle, 4);

        game.setPlayerShotTimer(0);
        game.playerBullets.length = 0;
        p.shoot();
        expect(game.playerBullets.length).toBe(1);
        const b = game.playerBullets[0];
        expect(Math.atan2(b.dy, b.dx)).toBeCloseTo(aimAngle, 4);
    });

    it('snaps floating stick origin to initial thumb touch in left/right deck halves', () => {
        if (!input.showTouchControls) input.toggleShowTouchControls();
        const canvas = document.getElementById('touchControlsCanvas');
        canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 150 });

        input.handleTouchStart({
            preventDefault() {},
            changedTouches: [
                { identifier: 1, clientX: 145, clientY: 64 },
                { identifier: 2, clientX: 640, clientY: 82 },
            ],
        });

        expect(input.movementTouch.active).toBe(true);
        expect(input.movementTouch.baseX).toBe(145);
        expect(input.movementTouch.baseY).toBe(64);
        expect(input.shootingTouch.active).toBe(true);
        expect(input.shootingTouch.baseX).toBe(640);
        expect(input.shootingTouch.baseY).toBe(82);
    });
});
