import { PLAYER_ID } from './entities/Player.js';

export const PHASE = Object.freeze({
    PLAYER: 'player',
    ENVIRONMENT: 'environment',
    ENEMY: 'enemy',
});

/** Plain container for all mutable game state. No DOM, no rendering. */
export class GameState {
    constructor({ seed, balance, rng }) {
        this.seed = seed;
        this.balance = balance;
        this.rng = rng; // combat / AI randomness
        this.dungeonsCleared = 0;
        this.grid = null;
        this.start = null;
        this.exit = null;
        this.player = null;
        this.enemies = [];
        this.phase = PHASE.PLAYER;
        this.turnNumber = 0;
        this.pendingRelicPicks = 0;
        this.floorModifier = null;
        this.exitLocked = false;
        this.endlessMode = false;
        this.bossesSlain = 0;
        this.nextEnemyId = 1;
        this.over = false;
    }

    enemyAt(x, y) {
        return this.enemies.find((e) => e.x === x && e.y === y && e.hp > 0) || null;
    }

    enemyById(id) {
        return this.enemies.find((e) => e.id === id) || null;
    }

    entityById(id) {
        return id === PLAYER_ID ? this.player : this.enemyById(id);
    }

    isOccupied(x, y) {
        return (this.player.x === x && this.player.y === y) || !!this.enemyAt(x, y);
    }
}
