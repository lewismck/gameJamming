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
        this.endTurnBtn = document.getElementById('end-turn-btn');

        this.init();
    }

    init() {
        this.renderGrid();
        this.updateUI();
        this.setupEventListeners();
        this.showValidMoves();
    }

    setupEventListeners() {
        this.endTurnBtn.addEventListener('click', () => this.endTurn());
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
        this.renderPlayer();
    }

    clearValidMoves() {
        const validTiles = document.querySelectorAll('.valid-move');
        validTiles.forEach(el => el.classList.remove('valid-move'));
    }

    showValidMoves() {
        this.clearValidMoves();
        if (this.turnManager.currentTurn !== 'player' || !this.player.hasMoves()) return;

        const reachable = this.grid.getReachableTiles(this.player.x, this.player.y, this.player.movesRemaining);
        reachable.forEach(t => {
            const el = document.querySelector(`.tile[data-x="${t.x}"][data-y="${t.y}"]`);
            if (el) el.classList.add('valid-move');
        });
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

    async handleTileClick(x, y) {
        if (this.turnManager.currentTurn !== 'player') return;
        if (!this.player.hasMoves()) return;

        // Check if clicked tile is a valid move
        const tileEl = document.querySelector(`.tile[data-x="${x}"][data-y="${y}"]`);
        if (!tileEl.classList.contains('valid-move')) return;

        const path = this.grid.getPath(this.player.x, this.player.y, x, y);
        if (path) {
            // Execute path
            for (const step of path) {
                await new Promise(resolve => setTimeout(resolve, 200)); // Animation delay
                this.player.move(step.x - this.player.x, step.y - this.player.y);
                this.updateUI();

                const currentTile = this.grid.getTile(this.player.x, this.player.y);
                if (currentTile.type === TILE_TYPES.EXIT) {
                    // Simple win alert for prototype
                    setTimeout(() => {
                        if (confirm('Level Complete! Play again?')) {
                            location.reload();
                        }
                    }, 100);
                    return;
                }
            }
            // Re-calculate valid moves after full movement
            this.showValidMoves();
        }
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new Game();
});
