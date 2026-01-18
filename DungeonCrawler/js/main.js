import { Grid, TILE_TYPES } from './grid.js';
import { Player } from './player.js';
import { TurnManager } from './turnManager.js';

const ROWS = 11;
const COLS = 9;

class Game {
    constructor() {
        this.grid = new Grid(ROWS, COLS);
        this.player = new Player(this.grid.startPos.x, this.grid.startPos.y);
        this.turnManager = new TurnManager();

        this.gridContainer = document.getElementById('game-grid');
        this.turnDisplay = document.getElementById('turn-display');
        this.movesDisplay = document.getElementById('moves-left');
        this.moveBtn = document.getElementById('move-btn');
        this.endTurnBtn = document.getElementById('end-turn-btn');
        this.overlay = document.getElementById('level-complete-overlay');
        this.attackBtn = document.getElementById('attack-btn');
        this.tabBtns = document.querySelectorAll('.tab-btn');

        this.currentMode = 'move'; // 'move' | 'attack'
        this.selectedTarget = null; // {x, y, path, cost} for move
        this.selectedAttackTarget = null; // {x,y} for attack
        this.init();
    }

    init() {
        this.renderGrid();
        this.updateUI();
        this.setupEventListeners();
        this.showValidMoves();
    }

    restartLevel() {
        // Create new grid (new dungeon)
        this.grid = new Grid(ROWS, COLS);
        // Reset player to start position
        this.player = new Player(this.grid.startPos.x, this.grid.startPos.y);
        // Reset turn manager if needed (starts at player anyway)
        this.turnManager = new TurnManager();

        // Re-render
        this.renderGrid();
        this.updateUI();
        this.clearSelection();
        this.showValidMoves();
    }

    setupEventListeners() {
        this.endTurnBtn.addEventListener('click', () => this.endTurn());
        this.moveBtn.addEventListener('click', () => this.executeMove());

        this.tabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.switchMode(e.target.dataset.mode));
        });
    }

    switchMode(mode) {
        if (this.currentMode === mode) return;

        this.currentMode = mode;

        // Update Tabs
        this.tabBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });

        // Update Buttons
        if (mode === 'move') {
            this.moveBtn.classList.remove('hidden');
            this.attackBtn.classList.add('hidden');
        } else {
            this.moveBtn.classList.add('hidden');
            this.attackBtn.classList.remove('hidden');
        }

        // Reset Selections & Highlights
        this.clearSelection();
        this.clearValidMoves();
        this.showValidMoves(); // Re-calculates based on mode
    }

    endTurn() {
        // Player manually ends turn
        const nextTurn = this.turnManager.nextTurn();
        this.clearValidMoves();
        this.updateUI();
        this.processTurnCycle();
    }

    processTurnCycle() {
        if (this.turnManager.currentTurn !== 'player') {
            const current = this.turnManager.currentTurn;
            console.log(`Processing ${current} turn...`);

            // Artificial delay for Environment and Enemy turns
            setTimeout(() => {
                this.turnManager.nextTurn();
                this.updateUI();

                if (this.turnManager.currentTurn !== 'player') {
                    this.processTurnCycle();
                } else {
                    // Back to player
                    this.player.resetMoves();
                    this.updateUI();
                    this.showValidMoves();
                }
            }, 500); // delay for visibility
        }
    }

    updateUI() {
        this.turnDisplay.textContent = `Turn: ${this.turnManager.currentTurn.charAt(0).toUpperCase() + this.turnManager.currentTurn.slice(1)}`;
        this.movesDisplay.textContent = `Moves: ${this.player.movesRemaining}`;
        this.endTurnBtn.disabled = this.turnManager.currentTurn !== 'player';
        this.moveBtn.disabled = !this.selectedTarget || this.turnManager.currentTurn !== 'player';
        this.renderPlayer();
    }

    clearValidMoves() {
        // Clear Move Highlights
        const validTiles = document.querySelectorAll('.valid-move');
        validTiles.forEach(el => el.classList.remove('valid-move'));

        // Clear Attack Highlights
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
        this.moveBtn.disabled = true;
    }

    showValidMoves() {
        this.clearValidMoves();
        if (this.turnManager.currentTurn !== 'player' || !this.player.hasMoves()) return;

        if (this.currentMode === 'move') {
            const reachable = this.grid.getReachableTiles(this.player.x, this.player.y, this.player.movesRemaining);
            reachable.forEach(t => {
                const el = document.querySelector(`.tile[data-x="${t.x}"][data-y="${t.y}"]`);
                if (el) el.classList.add('valid-move');
            });
        } else if (this.currentMode === 'attack') {
            const attackable = this.getAttackableTiles();
            attackable.forEach(t => {
                const el = document.querySelector(`.tile[data-x="${t.x}"][data-y="${t.y}"]`);
                if (el) el.classList.add('valid-attack');
            });
        }
    }

    getAttackableTiles() {
        const tiles = [];
        // All adjacent squares (including diagonals)
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;

                const tx = this.player.x + dx;
                const ty = this.player.y + dy;

                if (this.grid.isValid(tx, ty)) {
                    const tile = this.grid.getTile(tx, ty);
                    // traversable squares only as per request? 
                    // "highlight all traversable squares in a 1 square radius"
                    // Assuming walls are not traversable.
                    if (tile.type !== TILE_TYPES.WALL) {
                        tiles.push({ x: tx, y: ty });
                    }
                }
            }
        }
        return tiles;
    }

    renderGrid() {
        this.gridContainer.innerHTML = '';
        this.grid.tiles.forEach(row => {
            row.forEach(tile => {
                const div = document.createElement('div');
                div.classList.add('tile', tile.type);
                div.dataset.x = tile.x;
                div.dataset.y = tile.y;
                div.addEventListener('click', () => this.handleTileClick(tile.x, tile.y));
                this.gridContainer.appendChild(div);
            });
        });
        this.renderPlayer();
    }

    renderPlayer() {
        // Remove existing player div if any
        const existing = document.querySelector('.player');
        if (existing) existing.remove();

        // Find the tile element
        const tiles = document.querySelectorAll('.tile');
        const index = this.player.y * COLS + this.player.x;
        const tileEl = tiles[index];

        if (tileEl) {
            const playerDiv = document.createElement('div');
            playerDiv.classList.add('entity', 'player');
            tileEl.appendChild(playerDiv);
        }
    }

    handleTileClick(x, y) {
        if (this.turnManager.currentTurn !== 'player') return;

        if (this.currentMode === 'move') {
            if (!this.player.hasMoves()) return;

            // Check if clicked tile is a valid move
            const tileEl = document.querySelector(`.tile[data-x="${x}"][data-y="${y}"]`);
            if (!tileEl.classList.contains('valid-move')) return;

            // CHECK IF ALREADY SELECTED -> EXECUTE
            if (this.selectedTarget && this.selectedTarget.x === x && this.selectedTarget.y === y) {
                this.executeMove();
                return;
            }

            // ELSE -> SELECT IT
            this.selectTile(x, y, tileEl);
        } else {
            // Attack Mode Click (Placeholder for now, maybe just select?)
            const tileEl = document.querySelector(`.tile[data-x="${x}"][data-y="${y}"]`);
            if (tileEl.classList.contains('valid-attack')) {
                // For now just enable the button strictly, or do nothing as per "gameplay logic later"
                // But generally users like feedback.
                // Let's at least select it visually if we were adding selection logic.
                // For this task, we focus on UI.
                // Enable button maybe?
                this.attackBtn.disabled = false;
            }
        }
    }

    selectTile(x, y, tileEl) {
        this.clearSelection();

        const path = this.grid.getPath(this.player.x, this.player.y, x, y);
        if (path) {
            this.selectedTarget = { x, y, path, cost: path.length };
            tileEl.classList.add('selected-target');

            // Add Tooltip
            const tooltip = document.createElement('div');
            tooltip.classList.add('tooltip');
            tooltip.textContent = `${path.length} movement`;
            tileEl.appendChild(tooltip);

            this.moveBtn.disabled = false;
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
            this.player.move(step.x - this.player.x, step.y - this.player.y);
            this.updateUI();

            const currentTile = this.grid.getTile(this.player.x, this.player.y);
            if (currentTile.type === TILE_TYPES.EXIT) {
                // Use Overlay Transition
                this.overlay.classList.add('active');

                // Wait for fade in, then regenerate behind scenes
                setTimeout(() => {
                    this.restartLevel();
                    // Wait a bit more then fade out
                    setTimeout(() => {
                        this.overlay.classList.remove('active');
                    }, 400);
                }, 750);
                return;
            }
        }
        // Re-calculate valid moves after full movement
        this.clearSelection();
        this.showValidMoves();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new Game();
});
