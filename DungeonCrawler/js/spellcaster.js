
import { TILE_TYPES } from './grid.js';

export class Spellcaster {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.health = 2;
        this.moveRange = 2;
        this.xpValue = 15;
        this.name = 'Spellcaster';
        this.type = 'spellcaster';
        this.beamDamage = 2;
    }

    // Returns object with path taken and any attacks made
    // { path: [{x,y}], attack: {x, y, targetX, targetY, damage, hit: boolean} }
    move(grid, player, enemies) {
        const result = {
            path: [],
            attack: null
        };

        let currentMoves = this.moveRange;

        // 1. Check for Attack Opportunity First
        // Cost: 1 Move
        if (currentMoves > 0) {
            const attack = this.checkAttack(grid, player, enemies);
            if (attack) {
                result.attack = attack;
                currentMoves--;
                // User Request: Prioritise shooting rather than advancing.
                // If we attack, we hold position.
                return result;
            }
        }

        // 2. Move with remaining moves
        if (currentMoves > 0) {
            // Recalculate path from current pos (which hasn't changed yet, as attack is ranged)
            // But if we want to move *towards* player to get in range or just closer
            const fullPath = grid.getPath(this.x, this.y, player.x, player.y);

            if (fullPath && fullPath.length > 0) {
                const stepsToTake = Math.min(currentMoves, fullPath.length);

                for (let i = 0; i < stepsToTake; i++) {
                    const step = fullPath[i];

                    // Avoid Player overlap
                    if (step.x === player.x && step.y === player.y) break;

                    // Avoid Enemy overlap (simple check)
                    const overlap = enemies.find(e => e.x === step.x && e.y === step.y && e !== this);
                    if (overlap) break;

                    this.x = step.x;
                    this.y = step.y;
                    result.path.push({ x: this.x, y: this.y });
                }
            }
        }

        // If we didn't attack BEFORE moving, check properly if we can attack AFTER moving
        // (But requirements say "use one movement per turn to shoot", implying it's an action cost.
        // Usually tactical RPGs allow Move -> Action or Action -> Move. 
        // For simplicity, let's try Attack -> Move. If we couldn't attack, we moved. 
        // Can we Attack AFTER moving if we have 1 move left?

        if (!result.attack && currentMoves > 0 && result.path.length > 0) {
            // We moved, do we have AP left?
            // Actually currently we use ALL moves to move if we didn't attack.
            // Let's refine:
            // Priority: Check Attack -> If Can Attack, Attack (Cost 1) -> Move remaining (1).
            //          If Cannot Attack -> Move full range (2).
            //          (Advanced: Move 1 -> Check Attack -> Attack. But let's stick to simple priority for now).
        }

        return result;
    }

    checkAttack(grid, player, enemies) {
        // Line of sight check (Cardinal directions)
        const dx = player.x - this.x;
        const dy = player.y - this.y;

        // Must be aligned either X or Y
        if (dx !== 0 && dy !== 0) return null;

        // Determine direction
        const stepX = dx === 0 ? 0 : (dx > 0 ? 1 : -1);
        const stepY = dy === 0 ? 0 : (dy > 0 ? 1 : -1);

        // Check path for obstructions
        let cx = this.x + stepX;
        let cy = this.y + stepY;
        let hitEntity = null; // { type: 'player' | 'enemy', text: '...' }

        while (grid.isValid(cx, cy)) {
            // Wall Check
            const tile = grid.getTile(cx, cy);
            if (tile.type === TILE_TYPES.WALL || tile.type === TILE_TYPES.SPIKE_WALL) {
                return null; // Blocked by wall
            }

            // Entity Check
            // 1. Player
            if (cx === player.x && cy === player.y) {
                hitEntity = { type: 'player', obj: player };
                break; // Hit player
            }

            // 2. Other Enemies
            const enemy = enemies.find(e => e !== this && e.x === cx && e.y === cy);
            if (enemy) {
                hitEntity = { type: 'enemy', obj: enemy };
                break; // Hit enemy (friendly fire)
            }

            cx += stepX;
            cy += stepY;
        }

        if (hitEntity) {
            // Found a target
            // Apply Damage
            hitEntity.obj.takeDamage(this.beamDamage);

            return {
                sourceX: this.x,
                sourceY: this.y,
                targetX: hitEntity.obj.x,
                targetY: hitEntity.obj.y,
                hit: true,
                targetType: hitEntity.type,
                damage: this.beamDamage
            };
        }

        return null;
    }

    takeDamage(amount) {
        this.health -= amount;
    }

    isDead() {
        return this.health <= 0;
    }
}
