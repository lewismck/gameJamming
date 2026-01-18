import { getRandomInt } from './utils.js';

export class Slime {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.health = 3;
        this.moveRange = 2;
    }

    // Returns array of tiles visited (including new position) to leave trails
    move(grid, player) {
        // Simple pathfinding to player
        // We only move 2 steps max

        // Use grid.getPath to find full path to player
        const fullPath = grid.getPath(this.x, this.y, player.x, player.y);

        // If no path or path is just start/end (length 0 or 1?), just stay or move closer
        // grid.getPath returns array of {x, y} including steps, EXCLUDING start, INCLUDING end?
        // Checking grid.js:
        // queue = [{x: startX, y: startY, path: []}]
        // ... path: [...path, {x: n.x, y: n.y}]
        // So path is just the steps.

        if (!fullPath || fullPath.length === 0) {
            return [];
        }

        const stepsToTake = Math.min(this.moveRange, fullPath.length);
        const visited = [];

        for (let i = 0; i < stepsToTake; i++) {
            // Stop if we are about to hit the player (don't overlap yet, or maybe we do?)
            // Requirement: "seeking the player"
            // Usually enemies stop adjacent to attack.
            // For now, let's assume they stop if next step is player.

            const step = fullPath[i];
            if (step.x === player.x && step.y === player.y) {
                // Determine if we should stop or occupy same tile?
                // Usually in dungeon crawlers, different entities don't overlap.
                break;
            }

            // Should also check if another enemy is there?
            // For MVP with 1-2 slimes, simplified. 
            // Ideally Grid should know about entity positions.

            this.x = step.x;
            this.y = step.y;
            visited.push({ x: this.x, y: this.y });
        }

        return visited;
    }
}
