import { describe, it, expect } from 'vitest';
import { parseDebugFlags } from '../js/debug.js';
import { ParticleSystem } from '../js/render/fx/particles.js';
import { FloatingTextSystem } from '../js/render/fx/floatingText.js';
import { ProjectileSystem } from '../js/render/fx/projectiles.js';
import { HazardFxSystem } from '../js/render/fx/hazards.js';
import { DiceOverlay } from '../js/render/fx/dice.js';
import { TransitionEffect } from '../js/render/fx/transition.js';
import { Grid } from '../js/core/grid/Grid.js';
import { TILE } from '../js/core/grid/tiles.js';
import { drawExitFlourish } from '../js/render/art/tileArt.js';
import { drawTelegraphs } from '../js/render/fx/telegraphs.js';

function fakeCtx() {
    return {
        fillStyle: '#000',
        globalAlpha: 1,
        fillRect: () => {},
        drawImage: () => {},
        save: () => {},
        restore: () => {},
    };
}

describe('debug flags & FX smoke tests', () => {
    it('parses debug URL flags cleanly', () => {
        expect(parseDebugFlags('')).toEqual({
            forcedSeed: null,
            god: false,
            startDepth: 0,
            lightingEnabled: true,
            debugGrid: false,
            gallery: false,
        });

        expect(parseDebugFlags('?seed=42&god&depth=3&light=off&debug=grid&gallery')).toEqual({
            forcedSeed: 42,
            god: true,
            startDepth: 3,
            lightingEnabled: false,
            debugGrid: true,
            gallery: true,
        });
    });

    it('updates and draws particles, floating text, projectiles, hazards, dice, and transitions', () => {
        const ctx = fakeCtx();
        const particles = new ParticleSystem();
        particles.burst(2, 3, 'hit', 100);
        particles.burst(4, 4, 'skull', 100);
        particles.updateAndDraw(ctx, 200);

        const text = new FloatingTextSystem();
        text.spawnTile(1, 2, '-2', '#e6482e', 100);
        text.updateAndDraw(ctx, 250);

        const proj = new ProjectileSystem(particles);
        proj.spawnFireball({ x: 1, y: 1 }, { x: 4, y: 1 }, 300, 100);
        proj.spawnBeam({ x: 2, y: 2 }, { x: 2, y: 6 }, 300, 100);
        proj.spawnBeam({ x: 4, y: 4 }, { x: 7, y: 7 }, 300, 100);
        proj.spawnMelee({ x: 3, y: 3 }, { x: 4, y: 4 }, 200, 100);
        proj.updateAndDraw(ctx, 200);

        const haz = new HazardFxSystem();
        haz.triggerSpikes(
            [
                { x: 2, y: 1, dx: 0, dy: -1 },
                { x: 2, y: 3, dx: 0, dy: 1 },
                { x: 1, y: 2, dx: -1, dy: 0 },
                { x: 3, y: 2, dx: 1, dy: 0 },
            ],
            400,
            100,
        );
        haz.triggerFire([{ x: 3, y: 3 }], 400, 100);
        haz.updateAndDraw(ctx, 200);

        const dice = new DiceOverlay();
        dice.active = { roll: 19, damage: 4, crit: true, phase: 'result' };
        dice.updateAndDraw(ctx, 200);

        const tr = new TransitionEffect();
        tr.fadeOut(400, 100);
        tr.updateAndDraw(ctx, 250);

        const grid = new Grid(9, 11);
        grid.set(4, 0, TILE.EXIT);
        drawExitFlourish(ctx, grid, 500, false);
        drawExitFlourish(ctx, grid, 500, true);

        const enemies = new Map([
            [1, { id: 1, type: 'spellcaster', x: 4, y: 2, hp: 2, aim: { dx: 0, dy: 1 } }],
            [2, { id: 2, type: 'gremlin', x: 3, y: 9, hp: 2, aim: null }],
        ]);
        drawTelegraphs(ctx, grid, { x: 4, y: 10 }, enemies, 300);
    });
});
