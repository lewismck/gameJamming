import { getRandomInt } from './utils.js';
import { GameLog } from './gameLog.js';
export class Slime {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.health = 3;
        this.moveRange = 2;
        this.xpValue = 10;
        this.name = 'Slime';
    }

    // Returns object with path taken and any attacks made
    // { path: [{x,y}], attack: null }
    move(grid, player, enemies) {
        // Simple pathfinding to player
        // We only move 2 steps max
        GameLog.logMessage(this.name + " is moving");
        // Use grid.getPath to find full path to player
        const fullPath = grid.getPath(this.x, this.y, player.x, player.y);

        if (!fullPath || fullPath.length === 0) {
            return { path: [], attack: null };
        }

        const stepsToTake = Math.min(this.moveRange, fullPath.length);
        const visited = [];

        for (let i = 0; i < stepsToTake; i++) {
            // Stop if we are about to hit the player
            // Stop if we are about to hit another enemy


            const step = fullPath[i];
            if (step.x === player.x && step.y === player.y) {
                break;
            }
            const overlap = enemies.find(e => e.x === step.x && e.y === step.y && e !== this);
            if (overlap) break;


            this.x = step.x;
            this.y = step.y;
            visited.push({ x: this.x, y: this.y });
        }

        return { path: visited, attack: null };
    }

    takeDamage(amount) {
        GameLog.logMessage(this.name + " takes " + amount + " damage");
        this.health -= amount;
    }

    isDead() {
        return this.health <= 0;
    }
}
