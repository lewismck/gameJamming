import { TILE_TYPES } from './grid.js';

export class MovementManager {
    constructor(game) {
        this.game = game;
        this.selectedTarget = null;
    }

    clearValidMoves() {
        // Clear Move Highlights
        const validTiles = document.querySelectorAll('.valid-move');
        validTiles.forEach(el => el.classList.remove('valid-move'));

        // Clear Attack Highlights - kept here for unified clearing or move this to AttackManager later?
        // The user asked for clearValidMoves to be moved. 
        // In main.js it cleared both. Let's keep it clearing both for now or just move logic?
        // "clearValidMoves... could be moved into a movementManager.js class"
        const attackTiles = document.querySelectorAll('.valid-attack');
        attackTiles.forEach(el => el.classList.remove('valid-attack'));

        this.clearSelection();
    }

    clearSelection() {
        this.selectedTarget = null;
        document.querySelectorAll('.selected-target, .tooltip').forEach(el => {
            el.classList.remove('selected-target');
            if (el.classList.contains('tooltip')) el.remove();
        });
        if (this.game.moveBtn) {
            this.game.moveBtn.disabled = true;
        }
    }

    showValidMoves() {
        this.clearValidMoves();
        if (this.game.turnManager.currentTurn !== 'player' || !this.game.player.hasMoves()) return;

        if (this.game.currentMode === 'move') {
            const reachable = this.game.grid.getReachableTiles(this.game.player.x, this.game.player.y, this.game.player.movesRemaining);
            reachable.forEach(t => {
                const el = document.querySelector(`.tile[data-x="${t.x}"][data-y="${t.y}"]`);
                if (el) el.classList.add('valid-move');
            });
        } else if (this.game.currentMode === 'attack') {
            const attackable = this.game.getAttackableTiles();
            attackable.forEach(t => {
                const el = document.querySelector(`.tile[data-x="${t.x}"][data-y="${t.y}"]`);
                if (el) el.classList.add('valid-attack');
            });
        }
    }

    selectTile(x, y, tileEl) {
        this.clearSelection();

        const path = this.game.grid.getPath(this.game.player.x, this.game.player.y, x, y);
        if (path) {
            this.selectedTarget = { x, y, path, cost: path.length };
            tileEl.classList.add('selected-target');

            // Calculate potential damage
            let potentialDamage = 0;
            // path includes the steps to take. path[0] is the first step away from player.
            path.forEach(step => {
                let stepDamage = false;

                // 1. Check Enemy
                const enemyOnTile = this.game.enemies.find(e => e.x === step.x && e.y === step.y);
                if (enemyOnTile) {
                    stepDamage = true;
                }

                // 2. Check Slime Trail
                if (!stepDamage) {
                    const tile = this.game.grid.getTile(step.x, step.y);
                    if (tile && tile.slimeTrailTurns > 0) {
                        stepDamage = true;
                    }
                }

                if (stepDamage) {
                    potentialDamage += 1;
                }
            });

            // Add Tooltip
            const tooltip = document.createElement('div');
            tooltip.classList.add('tooltip');

            let tooltipText = `${path.length} movement`;
            if (potentialDamage > 0) {
                tooltipText += ` <span class="damage-tooltip">+ ${potentialDamage} damage</span>`;
            }

            tooltip.innerHTML = tooltipText;
            tileEl.appendChild(tooltip);

            this.game.moveBtn.disabled = false;
        }
    }

    async executeMove() {
        if (!this.selectedTarget) return;

        const path = this.selectedTarget.path;

        // Hide tooltip before moving
        const tooltips = document.querySelectorAll('.tooltip');
        tooltips.forEach(t => t.remove());

        // Execute path
        for (const step of path) {
            await new Promise(resolve => setTimeout(resolve, 200)); // Animation delay
            this.game.player.move(step.x - this.game.player.x, step.y - this.game.player.y);

            // CHECK INSTANT RELOCATION DAMAGE (Slime Trail OR Enemy Collision)
            const currentTile = this.game.grid.getTile(this.game.player.x, this.game.player.y);
            let tookDamage = false;

            // 1. Check Enemy Collision
            const enemyOnTile = this.game.enemies.find(e => e.x === this.game.player.x && e.y === this.game.player.y);
            if (enemyOnTile) {
                this.game.player.takeDamage(1);
                tookDamage = true;
            }

            // 2. Check slime trail collision
            if (!tookDamage && currentTile.slimeTrailTurns > 0) {
                this.game.player.takeDamage(1);
                tookDamage = true;
            }

            this.game.updateUI();

            // Damage Flash
            if (tookDamage) {
                this.game.triggerDamageFlash(step.x, step.y);
            }

            if (this.game.player.isDead()) {
                this.game.handlePlayerDeath();
                return; // Stop moving
            }

            if (currentTile.type === TILE_TYPES.EXIT) {
                // Use Overlay Transition
                this.game.overlay.classList.add('active');

                // Wait for fade in, then regenerate behind scenes
                setTimeout(() => {
                    // Level Complete Awards
                    this.game.player.xp += 100;
                    this.game.player.dungeonsCleared += 1;

                    this.game.restartLevel(true);
                    // Wait a bit more then fade out
                    setTimeout(() => {
                        this.game.overlay.classList.remove('active');
                    }, 400);
                }, 750);
                return;
            }
        }

        // Check for Chest
        const endTile = this.game.grid.getTile(this.game.player.x, this.game.player.y);
        if (endTile && endTile.type === TILE_TYPES.CHEST) {
            this.game.openChest(this.game.player.x, this.game.player.y);
        }

        // Re-calculate valid moves after full movement
        this.game.updateUI();
        this.clearSelection();
        this.showValidMoves();
    }
}
