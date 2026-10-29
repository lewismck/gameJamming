/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { installGameDom, installCanvasMock, createCanvasContextMock } from './helpers/setupDom.js';

beforeAll(() => {
    installGameDom();
    installCanvasMock();
});

describe('Step 6 — Graze & HECK BOMB System', () => {
    let grazeBomb, Player, Enemy, Bullet, events, BALANCE;

    beforeEach(async () => {
        grazeBomb = await import('../js/systems/grazeBomb.js');
        Player = (await import('../js/classes/Player.js')).Player;
        Enemy = (await import('../js/classes/Enemy.js')).Enemy;
        Bullet = (await import('../js/classes/Bullet.js')).Bullet;
        events = await import('../js/events.js');
        BALANCE = (await import('../js/balance.js')).BALANCE;

        grazeBomb.resetHeckState(1);
    });

    it('initializes heckState with 1 bomb charge, 0 meter, and 0 total grazes', () => {
        const state = grazeBomb.heckState;
        expect(state.bombs).toBe(1);
        expect(state.meter).toBe(0);
        expect(state.totalGrazes).toBe(0);
        expect(state.grazePulseTimer).toBe(0);
    });

    it('evaluates near-miss bullet as a graze and triggers strictly once per bullet', () => {
        const player = new Player(200, 400); // 30x30, center (215, 415)
        // Bullet positioned ~24px away from player center (outside hit radius ~16px, inside graze radius ~34px)
        const bullet = new Bullet(200 + 24, 400, 0, 1, false, '#F00', 10, 3, 'rect');

        expect(bullet.hasGrazed).toBeFalsy();

        // First pass: registers graze!
        const grazed = grazeBomb.evaluateGraze(player, bullet, 1);
        expect(grazed).toBe(true);
        expect(bullet.hasGrazed).toBe(true);
        expect(grazeBomb.heckState.totalGrazes).toBe(1);
        expect(grazeBomb.heckState.meter).toBeGreaterThan(0);
        expect(grazeBomb.heckState.grazePulseTimer).toBe(10);

        // Second pass: does NOT graze again (strictly once per bullet)
        const secondPass = grazeBomb.evaluateGraze(player, bullet, 1);
        expect(secondPass).toBe(false);
        expect(grazeBomb.heckState.totalGrazes).toBe(1);
    });

    it('does not graze bullets that are far away', () => {
        const player = new Player(200, 400);
        const farBullet = new Bullet(50, 50, 0, 1, false, '#F00', 10, 3, 'rect');

        const grazed = grazeBomb.evaluateGraze(player, farBullet, 1);
        expect(grazed).toBe(false);
        expect(farBullet.hasGrazed).toBeFalsy();
        expect(grazeBomb.heckState.totalGrazes).toBe(0);
    });

    it('charges the HECK meter and awards a new bomb at 100% (capped at maxCharges)', () => {
        const player = new Player(200, 400);
        let earnedEvents = 0;
        const unsub = events.on('bomb:earned', () => {
            earnedEvents++;
        });

        // Set meter close to 100%
        grazeBomb.heckState.meter = 99;
        grazeBomb.heckState.bombs = 1;

        const bullet = new Bullet(200 + 22, 400, 0, 1, false, '#F00', 10, 3, 'rect');
        grazeBomb.evaluateGraze(player, bullet, 1);

        // Meter crossed 100%: rolled over and awarded +1 bomb!
        expect(grazeBomb.heckState.bombs).toBe(2);
        expect(grazeBomb.heckState.meter).toBeLessThan(100);
        expect(earnedEvents).toBe(1);

        // Push bombs up to cap (3)
        grazeBomb.heckState.bombs = BALANCE.bomb.maxCharges; // 3
        grazeBomb.heckState.meter = 99;
        const b2 = new Bullet(200 + 22, 400, 0, 1, false, '#F00', 10, 3, 'rect');
        grazeBomb.evaluateGraze(player, b2, 1);

        expect(grazeBomb.heckState.bombs).toBe(BALANCE.bomb.maxCharges); // Still 3 (capped)

        unsub();
    });

    it('HECK BOMB clears all enemy bullets, deals heavy damage to all enemies, and grants invulnerability', () => {
        const player = new Player(200, 400);
        const enemy1 = new Enemy(100, 100, 'default');
        const enemy2 = new Enemy(300, 100, 'heavy');
        const hp1 = enemy1.health;
        const hp2 = enemy2.health;

        const bullets = [
            new Bullet(150, 200, 0, 1, false, '#F00', 10, 3),
            new Bullet(250, 300, 0, 1, false, '#F00', 10, 3),
            new Bullet(220, 380, 0, 1, false, '#F00', 10, 3),
        ];

        grazeBomb.heckState.bombs = 1;

        const res = grazeBomb.triggerHeckBomb({
            player,
            enemies: [enemy1, enemy2],
            enemyBullets: bullets,
            scoreMultiplier: 2,
        });

        expect(res.success).toBe(true);
        expect(res.clearedCount).toBe(3);
        expect(res.bonusScore).toBe(3 * BALANCE.bomb.bulletClearScore * 2);
        expect(grazeBomb.heckState.bombs).toBe(0);

        // Invulnerability granted (1.5s = 90 frames)
        expect(player.invincibilityTimer).toBe(BALANCE.bomb.iframes);

        // All bullets deactivated and array emptied
        expect(bullets.length).toBe(0);

        // Enemies took heavy damage (35)
        expect(enemy1.health).toBeLessThan(hp1);
        expect(enemy2.health).toBeLessThan(hp2);
    });

    it('HECK BOMB fails cleanly when charges are 0', () => {
        const player = new Player(200, 400);
        grazeBomb.heckState.bombs = 0;

        const res = grazeBomb.triggerHeckBomb({
            player,
            enemies: [],
            enemyBullets: [],
        });

        expect(res.success).toBe(false);
        expect(res.reason).toBe('no_bombs');
    });

    it('renders HECK HUD bar with progress and numeric bomb count', async () => {
        const hud = await import('../js/ui/hud.js');
        const heckEl = document.getElementById('heckStatus');

        grazeBomb.heckState.meter = 65;
        grazeBomb.heckState.bombs = 2;

        hud.renderHeckHud(heckEl, grazeBomb.heckState);

        expect(heckEl.innerHTML).toContain('HECK');
        const fill = heckEl.querySelector('.heck-bar-fill');
        expect(fill.style.width).toBe('65%');
        const countEl = heckEl.querySelector('.heck-bomb-count');
        expect(countEl).toBeDefined();
        expect(countEl.textContent).toBe('2');
        expect(countEl.classList.contains('active')).toBe(true);
        expect(heckEl.innerHTML).not.toContain('💣');

        // Test empty state (0 bombs)
        grazeBomb.heckState.bombs = 0;
        hud.renderHeckHud(heckEl, grazeBomb.heckState);
        const emptyCountEl = heckEl.querySelector('.heck-bomb-count');
        expect(emptyCountEl.textContent).toBe('0');
        expect(emptyCountEl.classList.contains('empty')).toBe(true);
    });

    it('renders center BOMB pushbutton on touch deck canvas with radial progress gauge', async () => {
        const input = await import('../js/input.js');
        const { PALETTE } = await import('../js/render/palette.js');

        // Should render touch deck containing the BOMB button without errors
        expect(() => input.drawTouchControlsOnTheirCanvas()).not.toThrow();

        // Detailed radial gauge verification across meter and bomb states
        const recordedArcs = [];
        const recordedTexts = [];
        const recordedStrokes = [];

        function createRecordingCtx() {
            recordedArcs.length = 0;
            recordedTexts.length = 0;
            recordedStrokes.length = 0;
            return {
                save: () => {},
                restore: () => {},
                beginPath: () => {},
                fill: () => {},
                stroke: function () { recordedStrokes.push(this.strokeStyle); },
                arc: function (cx, cy, r, sa, ea) { recordedArcs.push({ cx, cy, r, sa, ea, strokeStyle: this.strokeStyle }); },
                moveTo: () => {},
                lineTo: () => {},
                fillText: function (text, x, y) { recordedTexts.push({ text, x, y, fillStyle: this.fillStyle }); },
                fillStyle: '',
                strokeStyle: '',
                lineWidth: 1,
                lineCap: 'butt',
                textAlign: 'left',
                textBaseline: 'top',
                font: '',
            };
        }

        // State A: 0 bombs, 50% meter (charging)
        const ctxA = createRecordingCtx();
        input.drawDeckBombButton(ctxA, 150, 60, { bombs: 0, meter: 50, grazePulseTimer: 0 });
        expect(recordedTexts.map(t => t.text)).toContain('HECK');
        expect(recordedTexts.map(t => t.text)).toContain('50%');
        const gaugeArcA = recordedArcs.find(a => Math.abs(a.r - 24.5) < 0.1 && a.ea !== Math.PI * 2);
        expect(gaugeArcA).toBeDefined();
        expect(gaugeArcA.sa).toBeCloseTo(-Math.PI / 2);
        expect(gaugeArcA.ea).toBeCloseTo(-Math.PI / 2 + 0.5 * Math.PI * 2);

        // State B: 1 bomb, 20% meter (armed, charging toward next bomb)
        const ctxB = createRecordingCtx();
        input.drawDeckBombButton(ctxB, 150, 60, { bombs: 1, meter: 20, grazePulseTimer: 0 });
        expect(recordedTexts.map(t => t.text)).toContain('BOMB');
        expect(recordedTexts.map(t => t.text)).toContain('x1');
        const gaugeArcB = recordedArcs.find(a => Math.abs(a.r - 24.5) < 0.1 && a.ea !== Math.PI * 2);
        expect(gaugeArcB).toBeDefined();
        expect(gaugeArcB.ea).toBeCloseTo(-Math.PI / 2 + 0.2 * Math.PI * 2);

        // State C: Max 3 bombs (full capacity) -> gauge sweeps 100% in solarGold
        const ctxC = createRecordingCtx();
        input.drawDeckBombButton(ctxC, 150, 60, { bombs: 3, meter: 50, grazePulseTimer: 0 });
        expect(recordedTexts.map(t => t.text)).toContain('BOMB');
        expect(recordedTexts.map(t => t.text)).toContain('x3');
        const gaugeArcC = recordedArcs.find(a => Math.abs(a.r - 24.5) < 0.1 && a.ea !== Math.PI * 2);
        expect(gaugeArcC).toBeDefined();
        expect(gaugeArcC.ea).toBeCloseTo(-Math.PI / 2 + Math.PI * 2);
        expect(gaugeArcC.strokeStyle).toBe(PALETTE.solarGold);

        // State D: Graze pulse active -> flashes solarGold and emits expanding halo
        const ctxD = createRecordingCtx();
        input.drawDeckBombButton(ctxD, 150, 60, { bombs: 0, meter: 30, grazePulseTimer: 8 });
        const gaugeArcD = recordedArcs.find(a => Math.abs(a.r - 24.5) < 0.1 && a.ea !== Math.PI * 2);
        expect(gaugeArcD).toBeDefined();
        expect(gaugeArcD.strokeStyle).toBe(PALETTE.solarGold);
        // Halo ring recorded
        const haloRing = recordedArcs.find(a => a.r > 27);
        expect(haloRing).toBeDefined();
    });

    it('syncs touch-controls-active class on body when touch controls toggle', async () => {
        const input = await import('../js/input.js');
        expect(document.body).toBeDefined();

        // When showTouchControls is toggled, updateToggleTouchButtonText synchronizes document.body
        const initial = input.showTouchControls;
        input.updateToggleTouchButtonText();
        expect(document.body.classList.contains('touch-controls-active')).toBe(initial);

        input.toggleShowTouchControls();
        input.updateToggleTouchButtonText();
        expect(document.body.classList.contains('touch-controls-active')).toBe(!initial);

        // Restore
        input.toggleShowTouchControls();
        input.updateToggleTouchButtonText();
        expect(document.body.classList.contains('touch-controls-active')).toBe(initial);
    });

    it('executes useHeckBomb from game.js without throwing ReferenceError and spawns HECK BOMB!! floating text', async () => {
        const game = await import('../js/game.js');
        const floatingText = await import('../js/render/fx/floatingText.js');
        floatingText.clearFloatingTexts();

        game.initGame({ headless: true });
        grazeBomb.resetHeckState(1);

        expect(grazeBomb.heckState.bombs).toBe(1);

        // Act: trigger Heck bomb
        const res = game.useHeckBomb();
        expect(res.success).toBe(true);
        expect(grazeBomb.heckState.bombs).toBe(0);

        // Verify floating text was spawned without ReferenceError
        const texts = floatingText.getActiveFloatingTexts();
        const bombText = texts.find(t => t.text === 'HECK BOMB!!');
        expect(bombText).toBeDefined();
        expect(bombText.rainbow).toBe(true);
        expect(bombText.kind).toBe('combo');

        // Subsequent call when 0 charges remaining returns success: false
        const secondRes = game.useHeckBomb();
        expect(secondRes.success).toBe(false);
        expect(secondRes.reason).toBe('no_bombs');
    });

    it('triggers useHeckBomb via desktop space keypress in stepGame() safely', async () => {
        const game = await import('../js/game.js');
        const { keys } = await import('../js/input.js');
        const floatingText = await import('../js/render/fx/floatingText.js');
        floatingText.clearFloatingTexts();

        game.initGame({ headless: true });
        grazeBomb.resetHeckState(1);

        // Simulate pressing Space
        keys[' '] = true;
        game.stepGame();

        expect(keys._bombTriggered).toBe(true);
        expect(grazeBomb.heckState.bombs).toBe(0);

        // Releasing Space clears debounce flag
        keys[' '] = false;
        game.stepGame();
        expect(keys._bombTriggered).toBe(false);
    });
});
