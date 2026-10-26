/**
 * Color Cascade - Game Logic Architecture
 */

// --- 1. Constants & Configuration ---
const CONFIG = {
    COLS: 10,
    ROWS: 20,
    BLOCK_SIZE: 30, // in pixels
    DROP_INTERVAL_START: 800, // ms
    FLAGS: [
        {
            "name": "Classic Rainbow",
            "sequence": ["#E40303", "#FF8C00", "#FFED00", "#008026", "#004CFF", "#732982"],
            "fact": "Designed by Gilbert Baker in 1978, the rainbow flag is an iconic symbol of LGBTQ+ pride."
        },
        {
            "name": "Transgender Pride",
            "sequence": ["#5BCEFA", "#F5A9B8", "#FFFFFF", "#F5A9B8", "#5BCEFA"],
            "fact": "Designed by Monica Helms in 1999, the flag features stripes representing transmasculine, transfeminine, and non-binary identities."
        },
        {
            "name": "Bisexual Pride",
            "sequence": ["#D60270", "#D60270", "#9B4F96", "#0038A8", "#0038A8"],
            "fact": "Designed by Michael Page in 1998 to give the bisexual community its own distinct symbol and visibility."
        }
    ]
};

// Extract all unique colors from all flags to use in piece generation
const ACTIVE_COLORS = [...new Set(CONFIG.FLAGS.flatMap(flag => flag.sequence))];

// --- 2. Input Handling ---
class InputManager {
    constructor(gameController) {
        this.gameController = gameController;
        this.initKeyboard();
        this.initTouch();
    }

    initKeyboard() {
        document.addEventListener('keydown', (e) => {
            if (this.gameController.isGameOver || this.gameController.isResolving) return;
            switch(e.key) {
                case 'ArrowLeft':
                    this.gameController.movePiece(-1);
                    break;
                case 'ArrowRight':
                    this.gameController.movePiece(1);
                    break;
                case 'ArrowDown':
                    this.gameController.softDrop();
                    break;
                case 'ArrowUp':
                    this.gameController.hardDrop();
                    break;
                case ' ':
                case 'z':
                case 'Z':
                    this.gameController.cyclePieceColors();
                    break;
            }
        });
    }

    initTouch() {
        const btnLeft = document.getElementById('btnLeft');
        const btnRight = document.getElementById('btnRight');
        const btnDrop = document.getElementById('btnDrop');
        const btnCycle = document.getElementById('btnCycle');

        // Prevent default touch behaviors (like zooming)
        const preventDefault = (e) => e.preventDefault();

        if(btnLeft) {
            btnLeft.addEventListener('pointerdown', preventDefault);
            btnLeft.addEventListener('click', () => {
                if (!this.gameController.isGameOver && !this.gameController.isResolving) this.gameController.movePiece(-1);
            });
        }
        if(btnRight) {
            btnRight.addEventListener('pointerdown', preventDefault);
            btnRight.addEventListener('click', () => {
                if (!this.gameController.isGameOver && !this.gameController.isResolving) this.gameController.movePiece(1);
            });
        }
        if(btnDrop) {
            btnDrop.addEventListener('pointerdown', preventDefault);
            btnDrop.addEventListener('click', () => {
                if (!this.gameController.isGameOver && !this.gameController.isResolving) this.gameController.hardDrop();
            });
        }
        if(btnCycle) {
            btnCycle.addEventListener('pointerdown', preventDefault);
            btnCycle.addEventListener('click', () => {
                if (!this.gameController.isGameOver && !this.gameController.isResolving) this.gameController.cyclePieceColors();
            });
        }
    }
}

// --- 3. Rendering Engine ---
class Renderer {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById('nextCanvas');
        this.nextCtx = this.nextCanvas.getContext('2d');
        
        // Match canvas dimensions to config
        this.canvas.width = CONFIG.COLS * CONFIG.BLOCK_SIZE;
        this.canvas.height = CONFIG.ROWS * CONFIG.BLOCK_SIZE;
    }

    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    drawBlock(ctx, x, y, color, size = CONFIG.BLOCK_SIZE) {
        ctx.fillStyle = color;
        ctx.fillRect(x * size, y * size, size, size);
        
        // Subtle border for premium feel
        ctx.strokeStyle = 'rgba(0,0,0,0.5)';
        ctx.strokeRect(x * size, y * size, size, size);
        
        // Highlight top-left for 3D effect
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.moveTo(x * size, y * size);
        ctx.lineTo(x * size + size, y * size);
        ctx.lineTo(x * size, y * size + size);
        ctx.fill();
    }

    drawGrid(grid) {
        for (let r = 0; r < CONFIG.ROWS; r++) {
            for (let c = 0; c < CONFIG.COLS; c++) {
                const color = grid.getCell(r, c);
                if (color) {
                    this.drawBlock(this.ctx, c, r, color);
                } else {
                    // Draw faint grid lines
                    this.ctx.strokeStyle = 'rgba(255,255,255,0.05)';
                    this.ctx.strokeRect(c * CONFIG.BLOCK_SIZE, r * CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE, CONFIG.BLOCK_SIZE);
                }
            }
        }
    }

    drawPiece(piece) {
        const { x, y, blocks } = piece;
        for (let i = 0; i < blocks.length; i++) {
            if (y + i >= 0) {
                this.drawBlock(this.ctx, x, y + i, blocks[i]);
            }
        }
    }

    drawNextPiece(piece) {
        this.nextCtx.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        const size = CONFIG.BLOCK_SIZE;
        const offsetX = (this.nextCanvas.width - size) / 2 / size;
        const offsetY = (this.nextCanvas.height - (3 * size)) / 2 / size;

        for (let i = 0; i < piece.blocks.length; i++) {
            this.drawBlock(this.nextCtx, offsetX, offsetY + i, piece.blocks[i]);
        }
    }
}

// --- 4. Game Entities ---
class Piece {
    constructor() {
        this.x = Math.floor(CONFIG.COLS / 2) - 1;
        this.y = -3; // Start above the grid
        this.blocks = [
            this.getRandomColor(),
            this.getRandomColor(),
            this.getRandomColor()
        ];
    }

    getRandomColor() {
        return ACTIVE_COLORS[Math.floor(Math.random() * ACTIVE_COLORS.length)];
    }

    cycleColors() {
        // Move bottom color to top
        const bottomColor = this.blocks.pop();
        this.blocks.unshift(bottomColor);
    }
}

class Grid {
    constructor() {
        this.cells = Array.from({ length: CONFIG.ROWS }, () => Array(CONFIG.COLS).fill(null));
    }

    getCell(r, c) {
        if (r < 0 || r >= CONFIG.ROWS || c < 0 || c >= CONFIG.COLS) return null;
        return this.cells[r][c];
    }

    setCell(r, c, value) {
        if (r >= 0 && r < CONFIG.ROWS && c >= 0 && c < CONFIG.COLS) {
            this.cells[r][c] = value;
        }
    }

    isValidPosition(piece, newX, newY) {
        for (let i = 0; i < piece.blocks.length; i++) {
            const r = newY + i;
            const c = newX;

            if (c < 0 || c >= CONFIG.COLS || r >= CONFIG.ROWS) {
                return false; // Out of bounds
            }
            if (r >= 0 && this.cells[r][c] !== null) {
                return false; // Collision with existing block
            }
        }
        return true;
    }

    lockPiece(piece) {
        for (let i = 0; i < piece.blocks.length; i++) {
            const r = piece.y + i;
            const c = piece.x;
            if (r >= 0) {
                this.setCell(r, c, piece.blocks[i]);
            }
        }
    }

    // Grid Physics: Cascade falling
    applyGravity() {
        let changed = false;
        // Start from bottom row up to 1st row
        for (let c = 0; c < CONFIG.COLS; c++) {
            for (let r = CONFIG.ROWS - 2; r >= 0; r--) {
                if (this.cells[r][c] !== null) {
                    let targetRow = r;
                    // Find lowest empty cell in this column
                    while (targetRow + 1 < CONFIG.ROWS && this.cells[targetRow + 1][c] === null) {
                        targetRow++;
                    }
                    if (targetRow !== r) {
                        this.cells[targetRow][c] = this.cells[r][c];
                        this.cells[r][c] = null;
                        changed = true;
                    }
                }
            }
        }
        return changed;
    }

    // Match checking logic
    findMatches() {
        const matches = new Set();
        let matchedFlags = [];

        // Helper to check arrays equality
        const arraysEqual = (a, b) => a.length === b.length && a.every((val, index) => val.toUpperCase() === b[index].toUpperCase());

        for (const flag of CONFIG.FLAGS) {
            const seqForward = flag.sequence;
            const seqBackward = [...flag.sequence].reverse();
            const seqLen = seqForward.length;

            // Check Horizontal
            for (let r = 0; r < CONFIG.ROWS; r++) {
                for (let c = 0; c <= CONFIG.COLS - seqLen; c++) {
                    const slice = [];
                    for(let i=0; i<seqLen; i++) slice.push(this.cells[r][c+i]);

                    if (slice.every(val => val !== null)) {
                        if (arraysEqual(slice, seqForward) || arraysEqual(slice, seqBackward)) {
                            // Mark for deletion
                            for(let i=0; i<seqLen; i++) matches.add(`${r},${c+i}`);
                            if(!matchedFlags.includes(flag)) matchedFlags.push(flag);
                        }
                    }
                }
            }

            // Check Vertical
            for (let c = 0; c < CONFIG.COLS; c++) {
                for (let r = 0; r <= CONFIG.ROWS - seqLen; r++) {
                    const slice = [];
                    for(let i=0; i<seqLen; i++) slice.push(this.cells[r+i][c]);

                    if (slice.every(val => val !== null)) {
                        if (arraysEqual(slice, seqForward) || arraysEqual(slice, seqBackward)) {
                            for(let i=0; i<seqLen; i++) matches.add(`${r+i},${c}`);
                            if(!matchedFlags.includes(flag)) matchedFlags.push(flag);
                        }
                    }
                }
            }
        }

        return { matches, matchedFlags };
    }

    removeBlocks(matchesSet) {
        for (const matchStr of matchesSet) {
            const [r, c] = matchStr.split(',').map(Number);
            this.cells[r][c] = null;
        }
    }
}

// --- 5. Main Game Controller ---
class GameController {
    constructor() {
        this.grid = new Grid();
        this.renderer = new Renderer();
        this.inputManager = new InputManager(this);
        
        this.currentPiece = null;
        this.nextPiece = null;
        
        this.score = 0;
        this.isGameOver = false;
        this.isResolving = false;
        
        this.lastTime = 0;
        this.dropCounter = 0;
        this.dropInterval = CONFIG.DROP_INTERVAL_START;

        this.unlockedFlags = new Set();
        
        this.bindUI();
        this.resetGame();
    }

    bindUI() {
        document.getElementById('restartBtn').addEventListener('click', () => this.resetGame());
    }

    resetGame() {
        this.grid = new Grid();
        this.score = 0;
        this.updateScore(0);
        this.isGameOver = false;
        this.isResolving = false;
        this.dropInterval = CONFIG.DROP_INTERVAL_START;
        
        document.getElementById('gameOverScreen').classList.add('hidden');
        document.getElementById('inspirationPanel').classList.add('hidden');
        this.unlockedFlags.clear();

        this.spawnPiece();
        this.lastTime = performance.now();
        requestAnimationFrame((time) => this.update(time));
    }

    spawnPiece() {
        if (!this.nextPiece) {
            this.nextPiece = new Piece();
        }
        this.currentPiece = this.nextPiece;
        this.nextPiece = new Piece();
        this.renderer.drawNextPiece(this.nextPiece);

        // Check game over
        if (!this.grid.isValidPosition(this.currentPiece, this.currentPiece.x, this.currentPiece.y)) {
            // It might be blocked at spawning if grid is full
            this.gameOver();
        }
    }

    gameOver() {
        this.isGameOver = true;
        document.getElementById('gameOverScreen').classList.remove('hidden');
        document.getElementById('finalScore').innerText = this.score;
    }

    updateScore(points) {
        this.score += points;
        document.getElementById('score').innerText = this.score;
        // Simple difficulty progression
        this.dropInterval = Math.max(200, CONFIG.DROP_INTERVAL_START - Math.floor(this.score / 500) * 50);
    }

    showInspiration(flag) {
        if (!this.unlockedFlags.has(flag.name)) {
            this.unlockedFlags.add(flag.name);
            const panel = document.getElementById('inspirationPanel');
            const nameEl = document.getElementById('flagName');
            const factEl = document.getElementById('flagFact');
            
            nameEl.innerText = flag.name + " Unlocked!";
            // Color code title based on flag's first color
            nameEl.style.color = flag.sequence[0];
            factEl.innerText = flag.fact;
            
            panel.classList.remove('hidden');
            
            // Hide after 8 seconds
            setTimeout(() => {
                panel.classList.add('hidden');
            }, 8000);
        }
    }

    async resolveGridState() {
        this.isResolving = true;
        let stable = false;
        
        while (!stable) {
            // Apply gravity until blocks stop falling
            let falling = true;
            while(falling) {
                falling = this.grid.applyGravity();
                this.renderer.clear();
                this.renderer.drawGrid(this.grid);
                if(falling) await new Promise(r => setTimeout(r, 60)); // Small visual delay for cascade
            }

            // Check matches
            const { matches, matchedFlags } = this.grid.findMatches();
            
            if (matches.size > 0) {
                // Score calculation
                this.updateScore(matches.size * 100);
                
                // Show inspiration for matched flags
                matchedFlags.forEach(flag => this.showInspiration(flag));

                // Remove matched blocks
                this.grid.removeBlocks(matches);
                this.renderer.clear();
                this.renderer.drawGrid(this.grid);
                await new Promise(r => setTimeout(r, 200)); // flash/delay for clear
            } else {
                stable = true;
            }
        }
        
        this.spawnPiece();
        // Check game over again after spawning
        if (!this.grid.isValidPosition(this.currentPiece, this.currentPiece.x, this.currentPiece.y)) {
            this.gameOver();
        }
        this.isResolving = false;
    }

    // Inputs
    movePiece(dir) {
        if (this.grid.isValidPosition(this.currentPiece, this.currentPiece.x + dir, this.currentPiece.y)) {
            this.currentPiece.x += dir;
            this.draw();
        }
    }

    softDrop() {
        if (this.grid.isValidPosition(this.currentPiece, this.currentPiece.x, this.currentPiece.y + 1)) {
            this.currentPiece.y += 1;
            this.dropCounter = 0; // Reset timer
            this.draw();
        } else {
            // Lock piece
            this.grid.lockPiece(this.currentPiece);
            this.resolveGridState();
        }
    }

    hardDrop() {
        while (this.grid.isValidPosition(this.currentPiece, this.currentPiece.x, this.currentPiece.y + 1)) {
            this.currentPiece.y += 1;
        }
        this.grid.lockPiece(this.currentPiece);
        this.resolveGridState();
    }

    cyclePieceColors() {
        this.currentPiece.cycleColors();
        this.draw();
    }

    // Main Loop
    update(time) {
        if (this.isGameOver) return;
        if (this.isResolving) {
            this.lastTime = time; // keep last time updated so it doesn't jump
            requestAnimationFrame((t) => this.update(t));
            return;
        }

        const deltaTime = time - this.lastTime;
        this.lastTime = time;
        this.dropCounter += deltaTime;

        if (this.dropCounter > this.dropInterval) {
            this.softDrop();
        }

        this.draw();
        requestAnimationFrame((t) => this.update(t));
    }

    draw() {
        this.renderer.clear();
        this.renderer.drawGrid(this.grid);
        if (this.currentPiece && !this.isResolving) {
            this.renderer.drawPiece(this.currentPiece);
        }
    }
}

// --- 6. Bootstrap ---
window.addEventListener('DOMContentLoaded', () => {
    new GameController();
});
