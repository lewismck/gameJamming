import { Grid, TILE_TYPES } from './grid.js';
import { Player } from './player.js';
import { TurnManager } from './turnManager.js';
import { Slime } from './slime.js';
import { Spellcaster } from './spellcaster.js';

const ROWS = 11;
const COLS = 9;

class Game {
    constructor() {
        this.grid = new Grid(ROWS, COLS);
        this.player = new Player(this.grid.startPos.x, this.grid.startPos.y);
        this.turnManager = new TurnManager();
        this.enemies = [];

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

        // Attack UI Elements
        this.attackOverlay = document.getElementById('attack-overlay');
        this.d20Dice = document.getElementById('d20-dice');
        this.attackResult = document.getElementById('attack-result');
        this.fireballBtn = document.getElementById('fireball-btn');

        this.currentWeapon = 'sword'; // 'sword' | 'fireball'

        this.gameOverOverlay = document.getElementById('game-over-overlay');

        this.init();
    }

    init() {
        this.spawnEnemies();
        this.renderGrid();
        this.updateUI();
        this.setupEventListeners();
        this.showValidMoves();
    }

    restartLevel(keepStats = false) {
        this.gameOverOverlay.classList.remove('active');

        // Store stats if keeping them
        let currentXp = 0;
        let currentDungeons = 0;
        let currentHealth = 3;
        let initialFireballCount = 1;
        if (keepStats && this.player) {
            currentXp = this.player.xp;
            currentDungeons = this.player.dungeonsCleared;

            currentHealth = this.player.health;
            // Increment max charges on dungeon clear
            initialFireballCount = this.player.fireballCharges + 1;
        }

        // Create new grid (new dungeon)
        this.grid = new Grid(ROWS, COLS);
        // Reset player to start position
        this.player = new Player(this.grid.startPos.x, this.grid.startPos.y, initialFireballCount);

        // Restore stats
        if (keepStats) {
            this.player.xp = currentXp;
            this.player.dungeonsCleared = currentDungeons;
            this.player.health = currentHealth;
        }

        this.spawnEnemies();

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
        this.attackBtn.addEventListener('click', () => this.handleWeaponClick('sword'));
        this.fireballBtn.addEventListener('click', () => this.handleWeaponClick('fireball'));
        this.gameOverOverlay.addEventListener('click', () => this.restartLevel(false));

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
            this.fireballBtn.classList.add('hidden');
        } else {
            this.moveBtn.classList.add('hidden');
            this.attackBtn.classList.remove('hidden');
            this.fireballBtn.classList.remove('hidden');

            // Set initial active state
            this.updateWeaponButtons();
        }

        // Reset Selections & Highlights
        this.clearSelection();
        this.clearValidMoves();
        this.showValidMoves(); // Re-calculates based on mode
    }

    endTurn() {
        // Player manually ends turn
        const nextTurn = this.turnManager.nextTurn();
        this.endTurnBtn.classList.remove('end-turn-btn-highlight');
        this.clearValidMoves();
        this.updateUI();
        this.processTurnCycle();
    }

    processTurnCycle() {
        if (this.turnManager.currentTurn !== 'player') {
            const current = this.turnManager.currentTurn;
            console.log(`Processing ${current} turn...`);

            if (current === 'environment') {
                this.grid.processEnvironment();
                this.renderGrid();

                // Activate Spike Walls
                this.activateSpikeWalls();

                // CHECK DAMAGE FROM SLIME TRAIL (End of Player turn/Start of Env turn)
                // "If the player remains on a slimed tile at the end of their turn each environment turn they should take 1 damage."
                const tile = this.grid.getTile(this.player.x, this.player.y);
                if (tile && tile.slimeTrailTurns > 0) {
                    this.player.takeDamage(1);
                    this.triggerDamageFlash(this.player.x, this.player.y);
                }
            } else if (current === 'enemy') {
                this.moveEnemies();
                this.renderGrid();
            }

            // Check Death
            if (this.player.isDead()) {
                this.handlePlayerDeath();
                return;
            }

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

        // Update Health Pips
        const healthContainer = document.getElementById('health-display');
        healthContainer.innerHTML = '';
        for (let i = 0; i < this.player.health; i++) {
            const pip = document.createElement('div');
            pip.classList.add('health-pip');
            healthContainer.appendChild(pip);
        }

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
        // Don't strictly disable attack buttons here, as they are needed for switching
        // But we want to indicate they are not "Ready to Fire".
        // Let's assume handleWeaponClick checks 'selectedAttackTarget'.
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

    updateWeaponButtons() {
        if (this.currentMode !== 'attack') return;

        // Visual feedback for selected weapon
        if (this.currentWeapon === 'sword') {
            this.attackBtn.classList.add('active-weapon');
            this.fireballBtn.classList.remove('active-weapon');
        } else {
            this.attackBtn.classList.remove('active-weapon');
            this.fireballBtn.classList.add('active-weapon');
        }

        // Update Fireball Text with Charges
        this.fireballBtn.textContent = `Fireball x${this.player.fireballCharges}`;
    }

    handleWeaponClick(weaponType) {
        if (this.currentMode !== 'attack') return;

        // 1. Switch Weapon if different
        if (this.currentWeapon !== weaponType) {
            this.currentWeapon = weaponType;
            this.updateWeaponButtons();

            // Allow Fireball button to be enabled even if no target, so we can switch to it
            // Actually, we want them enabled so we can click them to switch.
            // But we also want them disabled as "Fire" buttons if no target.
            // This is tricky with one button doing both.
            // Solution: Always enable them for switching. Logic inside checks if we can fire.
            // But visually we want "Disabled" look if cannot fire?
            // Let's rely on `updateWeaponState` to handle the "Disabled" attribute logic for firing...
            // BUT wait, if it's disabled, we can't click it to switch!
            // Change: Don't disable the buttons for switching. Only validity check on fire.
            // OR: Keep them enabled, but style them as disabled if invalid target?

            // Let's just reset selection and show new ranges
            this.clearSelection();
            this.showValidMoves();
            return;
        }

        // 2. Same Weapon -> Attempt to Fire
        if (this.selectedAttackTarget) {
            if (this.currentWeapon === 'sword') {
                this.performSwordAttack();
            } else {
                this.performFireballAttack();
            }
        }
    }

    getAttackableTiles() {
        if (this.currentWeapon === 'sword') {
            return this.getSwordTargets();
        } else {
            return this.getFireballTargets();
        }
    }

    getSwordTargets() {
        const tiles = [];
        // All adjacent squares (including diagonals)
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;

                const tx = this.player.x + dx;
                const ty = this.player.y + dy;

                if (this.grid.isValid(tx, ty)) {
                    const tile = this.grid.getTile(tx, ty);
                    if (tile.type !== TILE_TYPES.WALL) {
                        tiles.push({ x: tx, y: ty });
                    }
                }
            }
        }
        return tiles;
    }

    getFireballTargets() {
        const tiles = [];
        const directions = [
            { dx: 0, dy: -1 }, // Up
            { dx: 0, dy: 1 },  // Down
            { dx: -1, dy: 0 }, // Left
            { dx: 1, dy: 0 }   // Right
        ];

        directions.forEach(dir => {
            let cx = this.player.x + dir.dx;
            let cy = this.player.y + dir.dy;

            while (this.grid.isValid(cx, cy)) {
                const tile = this.grid.getTile(cx, cy);

                // Wall blocks line of fire
                if (tile.type === TILE_TYPES.WALL || tile.type === TILE_TYPES.SPIKE_WALL) break;

                // Add to valid targets
                tiles.push({ x: cx, y: cy });

                // Enemy blocks line of fire (but is a valid target itself)
                const enemy = this.enemies.find(e => e.x === cx && e.y === cy);
                if (enemy) break;

                cx += dir.dx;
                cy += dir.dy;
            }
        });

        return tiles;
    }

    renderGrid() {
        this.gridContainer.innerHTML = '';
        this.grid.tiles.forEach(row => {
            row.forEach(tile => {
                const div = document.createElement('div');
                div.classList.add('tile', tile.type);
                if (tile.slimeTrailTurns > 0) {
                    div.classList.add('slime-trail');
                }
                div.dataset.x = tile.x;
                div.dataset.y = tile.y;
                div.addEventListener('click', () => this.handleTileClick(tile.x, tile.y));
                this.gridContainer.appendChild(div);
            });
        });
        this.renderPlayer();
        this.renderEnemies();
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

            // Create Canvas
            const canvas = document.createElement('canvas');
            canvas.classList.add('player-canvas');
            // higher res for retina support if needed, but keeping it simple 100x100 for drawing
            canvas.width = 100;
            canvas.height = 100;

            const ctx = canvas.getContext('2d');
            this.drawPlayerSprite(ctx, 100, 100);

            playerDiv.appendChild(canvas);
            tileEl.appendChild(playerDiv);
        }
    }

    drawPlayerSprite(ctx, w, h) {
        // colour options
        const skinColour = '#f1c27d';
        const tunicColour = '#3498db';
        const metalColour = '#ecf0f1';
        const bladeColour = '#dfe6e9';
        const goldColour = '#f1c40f';
        const outlineColour = '#2c3e50';
        const bronzeColour = '#d35400';

        ctx.clearRect(0, 0, w, h);

        // Setup Outline
        ctx.strokeStyle = outlineColour;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';

        const centerX = w / 2;
        const centerY = h / 2;

        // 1. Sword (Behind Body, rotated)
        ctx.save();
        ctx.translate(centerX + w * 0.35, centerY - h * 0.2);
        ctx.rotate(20 * Math.PI / 180); // Little more angle

        // Blade
        ctx.fillStyle = bladeColour;
        ctx.fillRect(-4, -35, 8, 55);
        ctx.strokeRect(-4, -35, 8, 55); // Outline

        // Guard
        ctx.fillStyle = goldColour;
        ctx.fillRect(-10, 20, 20, 4);
        ctx.strokeRect(-10, 20, 20, 4); // Outline

        ctx.restore();

        // 2. Body (Tunic) - Squat Rectangle
        ctx.fillStyle = bronzeColour;
        const bodyW = w * 0.35; // Slightly wider
        const bodyH = h * 0.3;
        this.roundRect(ctx, centerX - bodyW / 2, centerY, bodyW, bodyH, 5, true, true);

        // 3. Shield (Heater Shape) - Left Side
        ctx.save();
        ctx.translate(centerX - w * 0.3, centerY - h * 0.05); // Slightly lower

        ctx.beginPath();
        // Heater shield drawing
        ctx.moveTo(-16, -20);
        ctx.lineTo(16, -20);
        ctx.quadraticCurveTo(20, 0, 0, 28);
        ctx.quadraticCurveTo(-20, 0, -16, -20);
        ctx.closePath();

        ctx.fillStyle = bronzeColour;
        ctx.fill();
        ctx.stroke(); // Outline

        // Shield Emblem (Gold circle)
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.strokeStyle = goldColour;
        ctx.lineWidth = 4;
        // ctx.fillStyle = goldColor;
        // ctx.fill();
        ctx.stroke();

        // Reset stroke for other elements
        ctx.strokeStyle = outlineColour;
        ctx.lineWidth = 2.5;

        ctx.restore();

        // 4. Head
        const headR = w * 0.24;
        const headX = centerX;
        const headY = centerY - h * 0.2;

        // Skin
        ctx.beginPath();
        ctx.arc(headX, headY, headR, 0, Math.PI * 2);
        ctx.fillStyle = skinColour;
        ctx.strokeStyle = outlineColour;
        ctx.fill();
        ctx.stroke();

        // Helmet Band (Forehead)
        ctx.beginPath();
        ctx.arc(headX, headY, headR + 1, Math.PI, 2 * Math.PI); // Top half
        ctx.strokeStyle = bronzeColour;
        ctx.lineWidth = 5;
        ctx.fillStyle = outlineColour;
        ctx.fill();
        ctx.stroke();

        // Reset stroke
        ctx.strokeStyle = outlineColour;
        ctx.lineWidth = 2.5;
    }

    roundRect(ctx, x, y, width, height, radius, fill, stroke) {
        if (typeof stroke === 'undefined') {
            stroke = true;
        }
        if (typeof radius === 'undefined') {
            radius = 5;
        }
        if (typeof radius === 'number') {
            radius = { tl: radius, tr: radius, br: radius, bl: radius };
        } else {
            var defaultRadius = { tl: 0, tr: 0, br: 0, bl: 0 };
            for (var side in defaultRadius) {
                radius[side] = radius[side] || defaultRadius[side];
            }
        }
        ctx.beginPath();
        ctx.moveTo(x + radius.tl, y);
        ctx.lineTo(x + width - radius.tr, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius.tr);
        ctx.lineTo(x + width, y + height - radius.br);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius.br, y + height);
        ctx.lineTo(x + radius.bl, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius.bl);
        ctx.lineTo(x, y + radius.tl);
        ctx.quadraticCurveTo(x, y, x + radius.tl, y);
        ctx.closePath();
        if (fill) {
            ctx.fill();
        }
        if (stroke) {
            ctx.stroke();
        }

    }

    handleTileClick(x, y) {
        if (this.turnManager.currentTurn !== 'player') return;

        // Clear existing info tooltips immediately on any click
        this.clearInfoTooltips();

        let actionTaken = false;

        if (this.currentMode === 'move') {
            if (this.player.hasMoves()) {
                // Check if clicked tile is a valid move
                const tileEl = document.querySelector(`.tile[data-x="${x}"][data-y="${y}"]`);

                // IF VALID MOVE -> Selection Logic
                if (tileEl && tileEl.classList.contains('valid-move')) {
                    // CHECK IF ALREADY SELECTED -> EXECUTE
                    if (this.selectedTarget && this.selectedTarget.x === x && this.selectedTarget.y === y) {
                        this.executeMove();
                        return;
                    }
                    // ELSE -> SELECT IT
                    this.selectTile(x, y, tileEl);
                    actionTaken = true;
                }
            }
        } else {
            // Attack Mode Click
            if (this.player.hasMoves()) {
                const tileEl = document.querySelector(`.tile[data-x="${x}"][data-y="${y}"]`);
                if (tileEl && tileEl.classList.contains('valid-attack')) {
                    // CHECK IF ALREADY SELECTED -> EXECUTE
                    if (this.selectedAttackTarget && this.selectedAttackTarget.x === x && this.selectedAttackTarget.y === y) {
                        this.handleWeaponClick(this.currentWeapon);
                        return;
                    }

                    // Select attack target
                    this.selectedAttackTarget = { x, y };

                    // Visual feedback
                    document.querySelectorAll('.selected-target').forEach(el => el.classList.remove('selected-target'));
                    tileEl.classList.add('selected-target');

                    this.attackBtn.disabled = false;
                    this.fireballBtn.disabled = false;
                    actionTaken = true;
                }
            }
        }

        if (!this.player.hasMoves()) {
            this.endTurnBtn.classList.add('end-turn-btn-highlight');
        }
        if (actionTaken) return;

        // FALLBACK: Show Info Tooltip (if not handled above)
        // Check if we clicked something interesting
        const tileEl = document.querySelector(`.tile[data-x="${x}"][data-y="${y}"]`);
        if (tileEl) {
            // Determine content
            let infoText = "";

            // 1. Enemy
            const enemy = this.enemies.find(e => e.x === x && e.y === y);
            if (enemy) {
                infoText = enemy.name;
            } else {
                // 2. Tile content
                const tile = this.grid.getTile(x, y);
                if (tile) {
                    if (tile.slimeTrailTurns > 0) {
                        infoText = "Slimed tile";
                    } else if (tile.type === TILE_TYPES.EXIT) {
                        infoText = "Exit";
                    } else if (tile.type === TILE_TYPES.START) {
                        infoText = "Start";
                    } else if (tile.type === TILE_TYPES.WALL) {
                        infoText = "Wall";
                    } else if (tile.type === TILE_TYPES.SPIKE_WALL) {
                        infoText = "Spike Wall";
                    } else if (tile.type === TILE_TYPES.FLOOR) {
                        infoText = "Floor";
                    } else if (tile.type === TILE_TYPES.CHEST) {
                        infoText = "Chest";
                    }
                }
            }

            if (infoText) {
                this.showInfoTooltip(tileEl, infoText);
            }
        }
    }

    clearInfoTooltips() {
        if (this.infoTooltipTimeout) {
            clearTimeout(this.infoTooltipTimeout);
            this.infoTooltipTimeout = null;
        }
        document.querySelectorAll('.info-tooltip').forEach(el => el.remove());
    }

    showInfoTooltip(tileEl, text) {
        this.clearInfoTooltips();

        const tooltip = document.createElement('div');
        tooltip.classList.add('tooltip', 'info-tooltip');
        tooltip.textContent = text;
        tileEl.appendChild(tooltip);

        this.infoTooltipTimeout = setTimeout(() => {
            tooltip.remove();
            this.infoTooltipTimeout = null;
        }, 600);
    }

    performSwordAttack() {
        // 1. Show Overlay
        this.attackOverlay.classList.add('active');
        this.attackResult.textContent = ''; // Clear previous text
        this.attackResult.style.color = '#fff';

        // 2. Start Spinning
        this.d20Dice.classList.add('spinning');
        var didDealDamage = false;
        var sparksX = null;
        var sparksY = null;
        var enemyKilled = false;
        var xpGained = 0;

        // 3. Wait for spin
        setTimeout(() => {
            // 4. Calculate Damage (0-4)
            const damage = Math.floor(Math.random() * 5); // 0, 1, 2, 3, 4

            // 5. Stop Spin & Show Result
            this.d20Dice.classList.remove('spinning');

            if (damage === 0) {
                this.attackResult.textContent = 'Miss';
                this.attackResult.style.color = '#bdc3c7'; // Grey
            } else {
                this.attackResult.textContent = `${damage} Damage`;
                this.attackResult.style.color = '#e74c3c'; // Red
                didDealDamage = true;
                sparksX = this.selectedAttackTarget.x;
                sparksY = this.selectedAttackTarget.y;
            }

            this.finalizeAttack(damage, didDealDamage, sparksX, sparksY);

            // 6. Wait before hiding overlay
            setTimeout(() => {
                this.attackOverlay.classList.remove('active');
            }, 250);

        }, 400);
    }

    performFireballAttack() {
        if (this.player.fireballCharges <= 0) {
            this.spawnFloatingText(this.player.x, this.player.y, "No Charges!", "#c9ceceff");
            return;
        }

        this.player.fireballCharges--;
        this.updateWeaponButtons();

        const damage = 2;
        const targetX = this.selectedAttackTarget.x;
        const targetY = this.selectedAttackTarget.y;

        // Visualize Beam
        this.visualizeBeam({
            allClear: false, // dummy
            sourceX: this.player.x,
            sourceY: this.player.y,
            targetX: targetX,
            targetY: targetY
        });

        // Delay slighty for impact
        setTimeout(() => {
            this.finalizeAttack(damage, true, targetX, targetY);
        }, 300);
    }

    finalizeAttack(damage, didDealDamage, sparksX, sparksY) {
        let enemyKilled = false;
        let xpGained = 0;

        // Apply Damage to Enemy
        if (didDealDamage) {
            const enemy = this.enemies.find(e => e.x === sparksX && e.y === sparksY);
            if (enemy) {
                enemy.takeDamage(damage);
                if (enemy.isDead()) {
                    // Remove from array
                    this.enemies = this.enemies.filter(e => e !== enemy);
                    // Add XP
                    xpGained += enemy.xpValue;
                    this.player.xp += xpGained;
                    enemyKilled = true;
                }
            }
        }

        // Cleanup Logic (Unified)
        // Consume a move action
        if (this.player.movesRemaining > 0) {
            this.player.movesRemaining--;
            this.updateUI();
        }

        // Re-render to show dead enemy removed
        this.renderGrid();
        this.updateUI();

        //Damage indicators
        if (didDealDamage && sparksX !== null) {
            this.spawnSparks(sparksX, sparksY);
            // Floating Text
            this.spawnFloatingText(sparksX, sparksY, `${damage} Dmg`, "#e74c3c");
        }
        if (enemyKilled) {
            this.spawnFloatingText(sparksX, sparksY, `+${xpGained} XP`, "#f1c40f");
        }

        this.clearSelection();
        this.selectedAttackTarget = null;

        this.showValidMoves();
    }



    activateSpikeWalls() {
        // Find all spike walls
        const spikeWalls = [];
        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                const tile = this.grid.getTile(x, y);
                if (tile.type === TILE_TYPES.SPIKE_WALL) {
                    spikeWalls.push(tile);
                }
            }
        }

        spikeWalls.forEach(wall => {
            const neighbors = [
                { x: wall.x, y: wall.y - 1 },
                { x: wall.x, y: wall.y + 1 },
                { x: wall.x - 1, y: wall.y },
                { x: wall.x + 1, y: wall.y }
            ];

            neighbors.forEach(n => {
                if (this.grid.isValid(n.x, n.y)) {
                    // Visuals
                    const tileEl = document.querySelector(`.tile[data-x="${n.x}"][data-y="${n.y}"]`);
                    if (tileEl) {
                        tileEl.classList.add('spiked');
                        // Remove class after animation
                        setTimeout(() => {
                            tileEl.classList.remove('spiked');
                        }, 600);
                    }

                    // Damage Logic
                    let damaged = false;
                    // Player?
                    if (this.player.x === n.x && this.player.y === n.y) {
                        this.player.takeDamage(1);
                        damaged = true;
                    }
                    // Enemy?
                    const enemy = this.enemies.find(e => e.x === n.x && e.y === n.y);
                    if (enemy) {
                        enemy.takeDamage(1);
                        if (enemy.isDead()) {
                            this.enemies = this.enemies.filter(e => e !== enemy);
                            this.player.xp += enemy.xpValue;
                        }
                        this.spawnFloatingText(n.x, n.y, "1 Damage", "#e74c3c");
                    }

                    if (damaged) {
                        this.triggerDamageFlash(n.x, n.y);
                    }
                }
            });
        });
    }

    spawnFloatingText(x, y, text, color = "#fff") {
        const tileEl = document.querySelector(`.tile[data-x="${x}"][data-y="${y}"]`);
        if (!tileEl) return;

        const floatEl = document.createElement('div');
        floatEl.classList.add('floating-text');
        floatEl.textContent = text;
        floatEl.style.color = color;

        tileEl.appendChild(floatEl);

        // Cleanup after animation
        floatEl.addEventListener('animationend', () => {
            floatEl.remove();
        });
    }

    spawnSparks(x, y) {
        const tileEl = document.querySelector(`.tile[data-x="${x}"][data-y="${y}"]`);
        if (!tileEl) return;

        const rect = tileEl.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        for (let i = 0; i < 15; i++) {
            const spark = document.createElement('div');
            spark.classList.add('spark');

            // Random direction
            const angle = Math.random() * Math.PI * 2;
            const velocity = 50 + Math.random() * 50; // Distance
            const tx = Math.cos(angle) * velocity;
            const ty = Math.sin(angle) * velocity;

            spark.style.setProperty('--tx', `${tx}px`);
            spark.style.setProperty('--ty', `${ty}px`);

            spark.style.left = '50%';
            spark.style.top = '50%';

            tileEl.appendChild(spark);

            // Cleanup
            spark.addEventListener('animationend', () => {
                spark.remove();
            });
        }
    }

    selectTile(x, y, tileEl) {
        this.clearSelection();

        const path = this.grid.getPath(this.player.x, this.player.y, x, y);
        if (path) {
            this.selectedTarget = { x, y, path, cost: path.length };
            tileEl.classList.add('selected-target');

            // Calculate potential damage
            let potentialDamage = 0;
            // path includes the steps to take. path[0] is the first step away from player.
            path.forEach(step => {
                let stepDamage = false;

                // 1. Check Enemy
                const enemyOnTile = this.enemies.find(e => e.x === step.x && e.y === step.y);
                if (enemyOnTile) {
                    stepDamage = true;
                }

                // 2. Check Slime Trail
                if (!stepDamage) {
                    const tile = this.grid.getTile(step.x, step.y);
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

            // CHECK INSTANT RELOCATION DAMAGE (Slime Trail OR Enemy Collision)
            const currentTile = this.grid.getTile(this.player.x, this.player.y);
            let tookDamage = false;

            // 1. Check Enemy Collision
            const enemyOnTile = this.enemies.find(e => e.x === this.player.x && e.y === this.player.y);
            if (enemyOnTile) {
                this.player.takeDamage(1);
                tookDamage = true;
            }

            // 2. Check slime trail collision
            if (!tookDamage && currentTile.slimeTrailTurns > 0) {
                this.player.takeDamage(1);
                tookDamage = true;
            }

            this.updateUI();

            // Damage Flash
            if (tookDamage) {
                this.triggerDamageFlash(step.x, step.y);
            }

            if (this.player.isDead()) {
                this.handlePlayerDeath();
                return; // Stop moving
            }

            if (currentTile.type === TILE_TYPES.EXIT) {
                // Use Overlay Transition
                this.overlay.classList.add('active');

                // Wait for fade in, then regenerate behind scenes
                setTimeout(() => {
                    // Level Complete Awards
                    this.player.xp += 100;
                    this.player.dungeonsCleared += 1;

                    this.restartLevel(true);
                    // Wait a bit more then fade out
                    setTimeout(() => {
                        this.overlay.classList.remove('active');
                    }, 400);
                }, 750);
                return;
            }
        }

        // Check for Chest
        const endTile = this.grid.getTile(this.player.x, this.player.y);
        console.log(endTile);
        if (endTile && endTile.type === TILE_TYPES.CHEST) {
            console.log('open chest');
            this.openChest(this.player.x, this.player.y);
        }

        // Re-calculate valid moves after full movement
        this.updateUI();
        this.clearSelection();
        this.showValidMoves();
    }

    spawnEnemies() {
        this.enemies = [];

        // 1. Spawn Slimes (1-3)
        const numSlimes = Math.floor(Math.random() * 3) + 1;
        this.spawnEntityType(Slime, numSlimes);

        // 2. Spawn Spellcasters (1-2)
        const numSpellcasters = Math.floor(Math.random() * 2) + 1; // 1 or 2
        this.spawnEntityType(Spellcaster, numSpellcasters);
    }

    spawnEntityType(TypeClass, count) {
        for (let i = 0; i < count; i++) {
            let placed = false;
            let attempts = 0;
            while (!placed && attempts < 50) {
                attempts++;
                const x = Math.floor(Math.random() * COLS);
                const y = Math.floor(Math.random() * ROWS);

                // Check basics: valid, not wall, not start, not exit
                if (!this.grid.isValid(x, y)) continue;
                const tile = this.grid.getTile(x, y);
                if (tile.type !== TILE_TYPES.FLOOR) continue;

                // Check conflicts: player
                if (x === this.player.x && y === this.player.y) continue;

                // Check conflicts: other enemies
                const overlap = this.enemies.some(e => e.x === x && e.y === y);
                if (overlap) continue;

                // Place
                this.enemies.push(new TypeClass(x, y));
                placed = true;
            }
        }
    }

    moveEnemies() {
        this.enemies.forEach(enemy => {
            const result = enemy.move(this.grid, this.player, this.enemies);

            // Unified return type: { path: [], attack: object|null }
            const pathTaken = result.path;

            if (result.attack) {
                setTimeout(() => {
                    this.visualizeBeam(result.attack);
                    if (result.attack.hit) {
                        // Floating Text for damage
                        this.spawnFloatingText(
                            result.attack.targetX,
                            result.attack.targetY,
                            `${result.attack.damage} Dmg`,
                            "#e74c3c"
                        );
                        this.triggerDamageFlash(result.attack.targetX, result.attack.targetY);

                        // Check for friendly fire kills
                        if (result.attack.targetType === 'enemy') {
                            const targetEnemy = this.enemies.find(e => e.x === result.attack.targetX && e.y === result.attack.targetY);
                            if (targetEnemy && targetEnemy.isDead()) {
                                // Cleanup handled by filter below primarily
                            }
                        }
                    }
                }, 50);
            }

            // Leave trails if it's a slime (or has ability to leave trails)
            if (enemy instanceof Slime && pathTaken.length > 0) {
                pathTaken.forEach(pos => {
                    this.grid.addSlimeTrail(pos.x, pos.y);
                });
            }
        });

        // Cleanup dead enemies from friendly fire
        this.enemies = this.enemies.filter(e => !e.isDead());
    }

    visualizeBeam(attack) {
        // Draw beam from source to target
        // We know it's a straight line
        const dx = Math.sign(attack.targetX - attack.sourceX);
        const dy = Math.sign(attack.targetY - attack.sourceY);

        let cx = attack.sourceX + dx;
        let cy = attack.sourceY + dy;

        while (cx !== attack.targetX || cy !== attack.targetY) {
            // Beam segments
            this.spawnBeamSegment(cx, cy, dx, dy);
            cx += dx;
            cy += dy;
        }
        // Hit effect on target
        this.spawnBeamSegment(attack.targetX, attack.targetY, dx, dy, true);
    }

    spawnBeamSegment(x, y, dx, dy, isHit = false) {
        const tileEl = document.querySelector(`.tile[data-x="${x}"][data-y="${y}"]`);
        if (!tileEl) return;

        const beam = document.createElement('div');
        beam.classList.add('beam-segment');

        // Rotate based on direction
        if (dx !== 0) {
            beam.classList.add('horizontal');
        } else {
            beam.classList.add('vertical');
        }

        if (isHit) {
            beam.classList.add('beam-hit');
        }

        tileEl.appendChild(beam);

        // Remove after animation
        setTimeout(() => {
            beam.remove();
        }, 500);
    }

    renderEnemies() {
        // Remove existing enemies
        document.querySelectorAll('.enemy').forEach(el => el.remove());

        this.enemies.forEach(enemy => {
            const tiles = document.querySelectorAll('.tile');
            const idx = enemy.y * COLS + enemy.x;
            const tileEl = tiles[idx];
            if (tileEl) {
                const div = document.createElement('div');
                const typeClass = enemy.type || 'slime'; div.classList.add('entity', 'enemy', typeClass);
                tileEl.appendChild(div);
            }
        });
    }


    triggerDamageFlash(x, y) {
        const playerEl = document.querySelector('.entity.player');
        const healthContainer = document.querySelector('.health-container');
        this.spawnFloatingText(x, y, '-1', 'red');

        if (playerEl) {
            playerEl.classList.remove('damage-flash'); // reset if already active
            void playerEl.offsetWidth; // trigger reflow
            playerEl.classList.add('damage-flash');
            setTimeout(() => playerEl.classList.remove('damage-flash'), 400);
        }

        if (healthContainer) {
            healthContainer.classList.remove('damage-flash');
            void healthContainer.offsetWidth;
            healthContainer.classList.add('damage-flash');
            setTimeout(() => healthContainer.classList.remove('damage-flash'), 400);
        }
    }

    openChest(x, y) {
        const tile = this.grid.getTile(x, y);
        console.log(tile);
        if (!tile || tile.type !== TILE_TYPES.CHEST) return;

        const content = tile.chestContent;
        let text = "";
        let color = "#f1c40f"; // Gold default

        console.log(content);
        if (content === 'health') {
            this.player.health += 1;
            console.log(this.player.health);
            // Cap at some reasonable max? Let's say 5 for now, or just let it grow. 
            // Implementation plan didn't specify cap, but infinite health is OP.
            // Let's cap at 5 for balance if we wanted, but for now uncapped is fine 
            // as dungeons get harder (theoretically). 
            // Actually, let's keep it simple: just +1.
            text = "+1 Health";
            color = "#e74c3c";
        } else if (content === 'fireball') {
            this.player.fireballCharges += 1;
            console.log(this.player.fireballCharges);
            text = "+1 Fireball";
            color = "#e67e22";
        }

        this.spawnFloatingText(x, y, text, color);

        // Remove Chest (turn to floor)
        tile.type = TILE_TYPES.FLOOR;
        // Re-render that tile
        // this.renderGrid();
        // this.updateUI();
    }


    handlePlayerDeath() {
        const statsContainer = document.getElementById('game-over-stats');
        if (statsContainer) {
            statsContainer.innerHTML = `
                <p>Total XP: ${this.player.xp}</p>
                <p>Dungeons Cleared: ${this.player.dungeonsCleared}</p>
            `;
        }
        this.gameOverOverlay.classList.add('active');
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new Game();
});
