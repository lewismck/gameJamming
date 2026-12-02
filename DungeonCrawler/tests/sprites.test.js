import { describe, it, expect } from 'vitest';
import { PALETTE } from '../js/config/palette.js';
import { PLAYER_IDLE, PLAYER_STEP } from '../js/render/art/sprites/player.js';
import { HELM_PORTRAIT } from '../js/render/art/sprites/portrait.js';
import {
    SLIME_SPRITE,
    SPELLCASTER_SPRITE,
    GREMLIN_SPRITE,
    ARCH_LICH_SPRITE,
} from '../js/render/art/sprites/enemies.js';
import {
    FLOOR_VARIANTS,
    WALL_TOP,
    WALL_FACE,
    SPIKE_WALL,
    CHEST_CLOSED,
    START_STAIRS,
    EXIT_STAIRS,
    FIRE_COALS,
    FIRE_EMBERS,
    FIRE_FLARE,
    SLIME_PUDDLE,
} from '../js/render/art/sprites/tiles.js';
import {
    D20_SPRITE,
    FIREBALL_SPRITE,
    SPIKE_POKE,
    SPIKE_POKE_N,
    SPIKE_POKE_S,
    SPIKE_POKE_W,
    SPIKE_POKE_E,
    SKULL_SPRITE,
} from '../js/render/art/sprites/fx.js';

const ALL_SPRITES = {
    PLAYER_IDLE,
    PLAYER_STEP,
    HELM_PORTRAIT,
    SLIME_SPRITE,
    SPELLCASTER_SPRITE,
    GREMLIN_SPRITE,
    ARCH_LICH_SPRITE,
    FLOOR_VARIANTS,
    WALL_TOP,
    WALL_FACE,
    SPIKE_WALL,
    CHEST_CLOSED,
    START_STAIRS,
    EXIT_STAIRS,
    FIRE_COALS,
    FIRE_EMBERS,
    FIRE_FLARE,
    SLIME_PUDDLE,
    D20_SPRITE,
    FIREBALL_SPRITE,
    SPIKE_POKE,
    SPIKE_POKE_N,
    SPIKE_POKE_S,
    SPIKE_POKE_W,
    SPIKE_POKE_E,
    SKULL_SPRITE,
};

describe('pixel-art sprite integrity', () => {
    for (const [name, sprite] of Object.entries(ALL_SPRITES)) {
        it(`${name} has 16x16 frames and valid PALETTE keys`, () => {
            expect(sprite.frames.length).toBeGreaterThanOrEqual(1);
            for (const [key, token] of Object.entries(sprite.palette)) {
                expect(key).toHaveLength(1);
                expect(PALETTE[token], `${name} token "${token}" missing from PALETTE`).toBeDefined();
            }

            sprite.frames.forEach((frame, idx) => {
                expect(frame, `${name} frame ${idx} height`).toHaveLength(16);
                frame.forEach((row, r) => {
                    expect(row, `${name} frame ${idx} row ${r}`).toHaveLength(16);
                    for (const ch of row) {
                        if (ch === '.') continue;
                        expect(sprite.palette[ch], `${name}[${idx}][${r}] unknown char '${ch}'`).toBeDefined();
                    }
                });
            });
        });
    }
});
