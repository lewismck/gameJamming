
import { TILE_TYPES } from './grid.js';
import { GameLog } from './gameLog.js';
export class Gremlin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.health = 2;
        this.moveRange = 3;
        this.xpValue = 15; // Slightly harder than slime (10), maybe same as spellcaster?
        this.name = 'Gremlin';
        this.type = 'gremlin';
        this.attackDamage = 1;
    }

    // Returns object with path taken and any attacks made
    // { path: [{x,y}], attack: {x, y, targetX, targetY, damage, hit: boolean} }
    move(grid, player, enemies) {
        // High priority: if adjacent to player, attack immediately.
        if (this.isAdjacent(player)) {
            GameLog.logMessage(this.name + " attacks the player");
            player.takeDamage(this.attackDamage);
            return {
                path: [],
                attack: {
                    sourceX: this.x,
                    sourceY: this.y,
                    targetX: player.x,
                    targetY: player.y,
                    hit: true,
                    targetType: 'player',
                    damage: this.attackDamage
                }
            };
        }

        GameLog.logMessage(this.name + " is moving");

        // Otherwise, move towards player
        // Use grid.getPath to find full path to player
        const fullPath = grid.getPath(this.x, this.y, player.x, player.y);

        if (!fullPath || fullPath.length === 0) {
            return { path: [], attack: null };
        }

        const stepsToTake = Math.min(this.moveRange, fullPath.length);
        const visited = [];

        for (let i = 0; i < stepsToTake; i++) {
            const step = fullPath[i];

            // Stop if we are about to hit the player
            if (step.x === player.x && step.y === player.y) {
                break;
            }

            // Avoid other enemies
            const overlap = enemies.find(e => e.x === step.x && e.y === step.y && e !== this);
            if (overlap) break;

            this.x = step.x;
            this.y = step.y;
            visited.push({ x: this.x, y: this.y });
        }

        return { path: visited, attack: null };
    }

    isAdjacent(entity) {
        const dx = Math.abs(this.x - entity.x);
        const dy = Math.abs(this.y - entity.y);
        // Adjacent includes diagonals
        return dx <= 1 && dy <= 1 && !(dx === 0 && dy === 0);
    }

    takeDamage(amount) {
        GameLog.logMessage(this.name + " takes " + amount + " damage");
        this.health -= amount;
    }

    isDead() {
        return this.health <= 0;
    }
}
