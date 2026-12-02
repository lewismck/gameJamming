import { TILE } from '../core/grid/tiles.js';
import { PALETTE } from '../config/palette.js';
import { TIMINGS } from '../config/timings.js';
import { computeBoardLayout, LOGICAL_W, LOGICAL_H, FRAME_PX, TILE_PX } from './layout.js';
import { makeOffscreenCanvas } from './spriteCache.js';
import { createTileTween, sampleTileTween } from './tween.js';
import { bakeFloorLayer, drawAnimatedTiles, drawExitFlourish } from './art/tileArt.js';
import { drawPlayerEntity, drawEnemyEntity } from './art/entityArt.js';
import { drawHighlights } from './fx/highlights.js';
import { drawTelegraphs } from './fx/telegraphs.js';
import { drawPixelText } from './pixelFont.js';

/**
 * Pixel-art canvas renderer.
 * Maintains a visual snapshot decoupled from instant core state mutations so
 * Timeline events can tween steps, flash hits, and show projectiles in sequence.
 */
export class CanvasRenderer {
    constructor(canvas, container, opts = {}) {
        this.canvas = canvas;
        this.container = container;
        this.ctx = canvas.getContext('2d');

        // Low-resolution 160x192 buffer + static floor layer cache
        this.buffer = makeOffscreenCanvas(LOGICAL_W, LOGICAL_H);
        this.bufCtx = this.buffer.getContext('2d');
        this.floorLayer = makeOffscreenCanvas(LOGICAL_W, LOGICAL_H);
        this.floorCtx = this.floorLayer.getContext('2d');

        this.layout = computeBoardLayout(320, 384, 1);
        this.grid = null;
        this.seed = 0;
        this.turnNumber = 0;
        this.exitLocked = false;
        this.floorDirty = true;

        this.visualPlayer = { x: 0, y: 0, moving: false, hitFlashUntil: 0, tween: null };
        this.visualEnemies = new Map(); // id -> { id, type, name, x, y, hitFlashUntil, tween }
        this.visualSlime = new Map(); // "x,y" -> turns
        this.visualChests = new Set(); // "x,y" for closed chests until EV.TILE_CHANGED plays

        this.highlights = {
            moveTargets: [],
            attackTargets: [],
            selected: null,
            path: null,
            hoverTile: null,
        };

        this.shake = { until: 0, mag: 0 };
        this.debugOptions = {
            lightingEnabled: opts.lightingEnabled ?? true,
            debugGrid: opts.debugGrid ?? false,
            gallery: opts.gallery ?? false,
        };

        // Optional Step 4 FX subsystems plugged in cleanly
        this.fx = {
            particles: null,
            floatingText: null,
            projectiles: null,
            hazards: null,
            dice: null,
            lighting: null,
            transition: null,
            galleryOverlay: null,
        };

        this._rafId = null;
        this._resizeHandler = () => this.resize();
        if (typeof window !== 'undefined') {
            window.addEventListener('resize', this._resizeHandler);
        }
        this.resize();
    }

    attachFx(modules) {
        Object.assign(this.fx, modules);
    }

    startLoop() {
        if (this._rafId !== null) return;
        const tick = (now) => {
            this.renderFrame(now);
            this._rafId = requestAnimationFrame(tick);
        };
        this._rafId = requestAnimationFrame(tick);
    }

    destroy() {
        if (this._rafId !== null) {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
        if (typeof window !== 'undefined') {
            window.removeEventListener('resize', this._resizeHandler);
        }
    }

    resize() {
        const rect = this.container?.getBoundingClientRect?.() ?? { width: 320, height: 384 };
        const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
        this.layout = computeBoardLayout(rect.width, rect.height, dpr);

        this.canvas.style.width = `${this.layout.cssWidth}px`;
        this.canvas.style.height = `${this.layout.cssHeight}px`;
        if (this.canvas.width !== this.layout.backingWidth) {
            this.canvas.width = this.layout.backingWidth;
        }
        if (this.canvas.height !== this.layout.backingHeight) {
            this.canvas.height = this.layout.backingHeight;
        }
        return this.layout;
    }

    syncFromState(state) {
        this.grid = state.grid;
        this.seed = state.seed ^ state.dungeonsCleared;
        this.turnNumber = state.turnNumber ?? 0;
        this.exitLocked = !!state.exitLocked;
        this.floorDirty = true;

        this.visualPlayer = {
            x: state.player.x,
            y: state.player.y,
            moving: false,
            hitFlashUntil: 0,
            tween: null,
        };

        this.visualEnemies.clear();
        for (const e of state.enemies) {
            if (e.hp <= 0) continue;
            this.visualEnemies.set(e.id, {
                id: e.id,
                type: e.type,
                name: e.name,
                x: e.x,
                y: e.y,
                hp: e.hp,
                maxHp: e.maxHp,
                isBoss: !!e.isBoss,
                aim: e.aim ? { ...e.aim } : null,
                bossTelegraph: e.bossTelegraph ? { ...e.bossTelegraph } : null,
                hitFlashUntil: 0,
                tween: null,
            });
        }

        this.visualSlime.clear();
        this.visualChests.clear();
        state.grid.forEach((tile) => {
            if (tile.slimeTurns > 0) {
                this.visualSlime.set(`${tile.x},${tile.y}`, tile.slimeTurns);
            }
            if (tile.type === TILE.CHEST) {
                this.visualChests.add(`${tile.x},${tile.y}`);
            }
        });
    }

    syncTelegraphs(state) {
        this.turnNumber = state.turnNumber ?? 0;
        for (const e of state.enemies) {
            const ve = this.visualEnemies.get(e.id);
            if (!ve) continue;
            ve.aim = e.aim ? { ...e.aim } : null;
            ve.bossTelegraph = e.bossTelegraph
                ? { ...e.bossTelegraph, rays: e.bossTelegraph.rays.map((r) => [...r]) }
                : null;
        }
    }

    setHighlights(next) {
        this.highlights = { ...this.highlights, ...next };
    }

    setHoverTile(tile) {
        this.highlights.hoverTile = tile;
    }

    setSlimeTiles(tiles) {
        // When environment decays slime, tiles holds full active list. When a slime adds trail,
        // we merge or replace? Let's replace only on full list when flagged, or merge individually:
        for (const t of tiles) {
            if (t.turns > 0) this.visualSlime.set(`${t.x},${t.y}`, t.turns);
            else this.visualSlime.delete(`${t.x},${t.y}`);
        }
    }

    replaceAllSlimeTiles(tiles) {
        this.visualSlime.clear();
        for (const t of tiles) {
            if (t.turns > 0) this.visualSlime.set(`${t.x},${t.y}`, t.turns);
        }
    }

    markFloorDirty() {
        this.floorDirty = true;
    }

    clearVisualChest(x, y) {
        this.visualChests.delete(`${x},${y}`);
    }

    tweenPlayerStep(from, to, durationMs = TIMINGS.stepMs) {
        this.visualPlayer.moving = true;
        this.visualPlayer.tween = createTileTween(from.x, from.y, to.x, to.y, durationMs);
    }

    stopPlayerTween(to) {
        this.visualPlayer.moving = false;
        this.visualPlayer.tween = null;
        if (to) {
            this.visualPlayer.x = to.x;
            this.visualPlayer.y = to.y;
        }
    }

    tweenEnemyStep(id, from, to, durationMs = Math.round(TIMINGS.stepMs * 0.75)) {
        const ve = this.visualEnemies.get(id);
        if (!ve) return;
        ve.tween = createTileTween(from.x, from.y, to.x, to.y, durationMs);
    }

    stopEnemyTween(id, to) {
        const ve = this.visualEnemies.get(id);
        if (!ve) return;
        ve.tween = null;
        if (to) {
            ve.x = to.x;
            ve.y = to.y;
        }
    }

    flashEntity(targetId, durationMs = TIMINGS.hitFlashMs) {
        const until = performance.now() + durationMs;
        if (targetId === 'player') {
            this.visualPlayer.hitFlashUntil = until;
        } else {
            const ve = this.visualEnemies.get(targetId);
            if (ve) ve.hitFlashUntil = until;
        }
    }

    removeVisualEnemy(id) {
        this.visualEnemies.delete(id);
    }

    setExitLocked(locked) {
        this.exitLocked = !!locked;
    }

    addVisualEnemy(e) {
        if (!e || e.hp <= 0) return;
        this.visualEnemies.set(e.id, {
            id: e.id,
            type: e.type,
            name: e.name,
            x: e.x,
            y: e.y,
            hp: e.hp,
            maxHp: e.maxHp,
            isBoss: !!e.isBoss,
            aim: e.aim ? { ...e.aim } : null,
            bossTelegraph: e.bossTelegraph ? { ...e.bossTelegraph } : null,
            hitFlashUntil: 0,
            tween: null,
        });
    }

    updateVisualEnemyHp(id, hp) {
        const ve = this.visualEnemies.get(id);
        if (ve) ve.hp = hp;
    }

    triggerShake(mag = 2, durationMs = 180) {
        this.shake = { mag, until: performance.now() + durationMs };
    }

    _updateTweens(now) {
        if (this.visualPlayer.tween) {
            const s = sampleTileTween(this.visualPlayer.tween, now);
            this.visualPlayer.x = s.x;
            this.visualPlayer.y = s.y;
            if (s.done) {
                this.visualPlayer.tween = null;
                this.visualPlayer.moving = false;
            }
        }
        for (const ve of this.visualEnemies.values()) {
            if (ve.tween) {
                const s = sampleTileTween(ve.tween, now);
                ve.x = s.x;
                ve.y = s.y;
                if (s.done) ve.tween = null;
            }
        }
    }

    renderFrame(now = performance.now()) {
        if (!this.bufCtx || !this.ctx) return;

        if (this.debugOptions.gallery && this.fx.galleryOverlay) {
            this.bufCtx.fillStyle = PALETTE.ink;
            this.bufCtx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
            this.fx.galleryOverlay(this.bufCtx, now);
            this._upscale(now);
            return;
        }

        if (!this.grid) return;

        if (this.floorDirty) {
            bakeFloorLayer(this.floorCtx, this.grid, this.seed);
            this.floorDirty = false;
        }

        this._updateTweens(now);

        const g = this.bufCtx;
        g.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

        // 1. Baked dungeon floor + walls
        g.drawImage(this.floorLayer, 0, 0);

        // 2. Animated floor tiles (spike traps, chests, exit glow, fire coals/embers, slime puddles)
        drawAnimatedTiles(g, this.grid, this.visualSlime, now, this.visualChests, this.turnNumber);

        // 3. Move / attack / selection highlights & enemy telegraphs
        drawHighlights(g, this.highlights, now);
        drawTelegraphs(g, this.grid, this.visualPlayer, this.visualEnemies, now);

        // 4. Entities (y-sorted so southern sprites naturally overlap northern ones)
        const entities = [
            { kind: 'player', y: this.visualPlayer.y, data: this.visualPlayer },
            ...Array.from(this.visualEnemies.values()).map((e) => ({ kind: 'enemy', y: e.y, data: e })),
        ].sort((a, b) => a.y - b.y);

        for (const ent of entities) {
            if (ent.kind === 'player') drawPlayerEntity(g, ent.data, now);
            else drawEnemyEntity(g, ent.data, now);
        }

        // 5. Hazards / Projectiles / Particles / Dice
        this.fx.hazards?.updateAndDraw(g, now);
        this.fx.projectiles?.updateAndDraw(g, now);
        this.fx.particles?.updateAndDraw(g, now);
        this.fx.dice?.updateAndDraw(g, now);

        // 6. Dithered torchlight
        if (this.debugOptions.lightingEnabled && this.fx.lighting) {
            this.fx.lighting.draw(g, {
                grid: this.grid,
                player: this.visualPlayer,
                enemies: this.visualEnemies,
                projectiles: this.fx.projectiles,
                timeMs: now,
                turnNumber: this.turnNumber,
            });
        }

        // 7. Exit objective beacon & Boss HP bar above darkness
        drawExitFlourish(g, this.grid, now, this.exitLocked);
        this._drawBossBar(g);

        // 8. Floating text (above lighting so damage & XP pop crisply)
        this.fx.floatingText?.updateAndDraw(g, now);

        // 8. Debug grid overlay
        if (this.debugOptions.debugGrid) {
            this._drawDebugGrid(g);
        }

        // 9. Level transition dithered dissolve
        this.fx.transition?.updateAndDraw(g, now);

        this._upscale(now);
    }

    _drawBossBar(g) {
        let boss = null;
        for (const ve of this.visualEnemies.values()) {
            if (ve.isBoss && ve.hp > 0) {
                boss = ve;
                break;
            }
        }
        if (!boss) return;

        const y = LOGICAL_H - 7;
        const barX = 48;
        const barW = LOGICAL_W - barX - 8;
        g.fillStyle = PALETTE.ink;
        g.fillRect(6, y - 1, LOGICAL_W - 12, 7);
        drawPixelText(g, 'ARCH-LICH', 8, y, {
            color: PALETTE.gold,
            shadow: null,
            align: 'left',
        });
        g.fillStyle = PALETTE.shadow;
        g.fillRect(barX, y, barW, 5);
        const fillW = Math.max(0, Math.round((boss.hp / Math.max(1, boss.maxHp)) * (barW - 2)));
        g.fillStyle = PALETTE.blood;
        g.fillRect(barX + 1, y + 1, fillW, 3);
        g.fillStyle = PALETTE.ember;
        g.fillRect(barX + 1, y + 1, fillW, 1);
    }

    _drawDebugGrid(g) {
        for (let y = 0; y < this.grid.rows; y++) {
            for (let x = 0; x < this.grid.cols; x++) {
                const px = FRAME_PX + x * TILE_PX;
                const py = FRAME_PX + y * TILE_PX;
                drawPixelText(g, `${x},${y}`, px + 1, py + 1, {
                    color: 'rgba(232,220,196,0.55)',
                    shadow: null,
                    align: 'left',
                });
            }
        }
    }

    _upscale(now) {
        const ctx = this.ctx;
        const bw = this.canvas.width;
        const bh = this.canvas.height;
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, bw, bh);

        let sx = 0;
        let sy = 0;
        if (this.shake.until > now) {
            const pxScale = bw / LOGICAL_W;
            const mag = this.shake.mag * pxScale;
            sx = Math.round((Math.random() * 2 - 1) * mag);
            sy = Math.round((Math.random() * 2 - 1) * mag);
        }
        ctx.drawImage(this.buffer, sx, sy, bw, bh);
    }
}
