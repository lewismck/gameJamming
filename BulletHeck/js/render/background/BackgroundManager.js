import { debugFlags } from '../../debug.js';
import {
    createNeonNebulaTheme,
    createSynthGridTheme,
    createAsteroidAlleyTheme,
    createCircuitCityTheme,
    createCandyCosmosTheme,
    createHyperspaceTheme,
} from './themes.js';

export const SECTOR_NAMES = [
    'NEON NEBULA',
    'SYNTH GRID',
    'ASTEROID ALLEY',
    'CIRCUIT CITY',
    'CANDY COSMOS',
    'HYPERSPACE WARP',
];

const THEME_FACTORIES = [
    createNeonNebulaTheme,
    createSynthGridTheme,
    createAsteroidAlleyTheme,
    createCircuitCityTheme,
    createCandyCosmosTheme,
    createHyperspaceTheme,
];

export const WARP_TRANSITION_FRAMES = 90;

export class BackgroundManager {
    constructor(seed = 1337) {
        this.baseSeed = seed;
        this.sector = debugFlags.sector !== null ? debugFlags.sector : 0;
        this.cycle = 0;
        this.theme = this._buildTheme(this.sector);
        this.warpTheme = createHyperspaceTheme(seed + 999);
        this.transition = null; // { timer, duration, targetSector, swapped }
    }

    _buildTheme(sectorIndex) {
        const cleanIndex = Math.max(0, Math.floor(sectorIndex));
        // If explicitly requesting sector 5 (Hyperspace), allow it; otherwise cycle 0..4 for normal gameplay progression
        const factoryIndex = cleanIndex === 5
            ? 5
            : cleanIndex % 5;
        this.cycle = Math.floor(cleanIndex / 5);
        const factory = THEME_FACTORIES[factoryIndex] || createNeonNebulaTheme;
        return factory(this.baseSeed + cleanIndex * 101);
    }

    get currentSectorName() {
        return this.theme ? this.theme.name : SECTOR_NAMES[0];
    }

    setSector(n, withTransition = false) {
        const target = Math.max(0, Math.floor(n));
        if (!withTransition) {
            this.sector = target;
            this.theme = this._buildTheme(target);
            this.transition = null;
            return;
        }
        this.transition = {
            timer: 0,
            duration: WARP_TRANSITION_FRAMES,
            targetSector: target,
            swapped: false,
        };
    }

    nextSector(withTransition = true) {
        // Normal progression cycles through the 5 main sectors (0..4, 5..9, etc.)
        const next = (this.sector === 5 ? 0 : this.sector + 1);
        this.setSector(next, withTransition);
    }

    reset() {
        const initial = debugFlags.sector !== null ? debugFlags.sector : 0;
        this.setSector(initial, false);
    }

    update(dt = 1) {
        if (this.theme) {
            this.theme.update(dt);
        }
        if (this.transition) {
            this.transition.timer += dt;
            this.warpTheme.update(dt * 1.6);
            const half = this.transition.duration * 0.5;
            if (!this.transition.swapped && this.transition.timer >= half) {
                this.sector = this.transition.targetSector;
                this.theme = this._buildTheme(this.sector);
                this.transition.swapped = true;
            }
            if (this.transition.timer >= this.transition.duration) {
                this.transition = null;
            }
        }
    }

    draw(ctx, w, h) {
        if (this.theme) {
            this.theme.draw(ctx, w, h);
        }
        // Subtle hue-tint veil on higher cycles so repeat loops feel fresh
        if (this.cycle > 0) {
            const cycleColors = [
                'rgba(255, 46, 151, 0.06)',
                'rgba(34, 240, 255, 0.06)',
                'rgba(124, 255, 79, 0.06)',
            ];
            ctx.fillStyle = cycleColors[(this.cycle - 1) % cycleColors.length];
            ctx.fillRect(0, 0, w, h);
        }
        if (this.transition) {
            const progress = this.transition.timer / this.transition.duration;
            const intensity = Math.sin(progress * Math.PI); // 0 -> 1 -> 0
            this.warpTheme.draw(ctx, w, h, intensity);
        }
    }

    resize(w, h) {
        if (this.theme && typeof this.theme.resize === 'function') {
            this.theme.resize(w, h);
        }
    }
}
