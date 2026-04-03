import { UIManager } from '../managers/UIManager.js';
import { EntityManager } from '../managers/EntityManager.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { Player } from '../classes/Player.js';
import { statsManager } from '../stats.js';
import { calculateScoreMultiplier } from '../utils/score.js';
import { 
    gameCanvasWidth, 
    gameCanvasHeight,
    setGameCanvasDimensions,
    baseEnemySpawnInterval,
    minEnemySpawnInterval,
    starSpawnInterval,
    planetSpawnInterval,
    randomShieldSpawnInterval,
    bossSpawnDifficultyThreshold,
    screenFlashDuration,
    touchControlsHeight,
    MULTIPLIER_THRESHOLDS,
    MAX_MULTIPLIER
} from '../constants.js';
import { processTouchInput, showTouchControls, updateToggleTouchButtonText, drawTouchControlsOnTheirCanvas } from '../input.js';

export class Game {
    constructor() {
        this.ui = new UIManager();
        this.em = new EntityManager();
        this.collision = new CollisionSystem(this.em, statsManager);
        
        this.gameCanvas = document.getElementById('gameCanvas');
        this.ctxGame = this.gameCanvas.getContext('2d');
        this.touchControlsCanvas = document.getElementById('touchControlsCanvas');
        this.ctxTouch = this.touchControlsCanvas.getContext('2d');

        this.gameCanvas.width = gameCanvasWidth;
        this.gameCanvas.height = gameCanvasHeight;
        this.touchControlsCanvas.height = touchControlsHeight;

        this.player = null;
        this.score = 0;
        this.consecutiveKills = 0;
        this.currentScoreMultiplier = 1;
        this.gameOver = false;
        this.gameRunning = false;
        
        this.enemySpawnTimer = 0;
        this.enemySpawnInterval = baseEnemySpawnInterval;
        this.originalEnemySpawnInterval = baseEnemySpawnInterval;
        this.difficultyTimer = 0;
        
        this.starSpawnTimer = 0;
        this.planetSpawnTimer = 0;
        this.screenFlashTimer = 0;
        this.randomShieldSpawnTimer = 0;
        
        this.bossActive = false;
        this.canSpawnBoss = true;
        this.bossSpawnDifficultyThreshold = bossSpawnDifficultyThreshold;

        this.setupEventListeners();
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
    }

    init() {
        this.gameOver = false;
        this.gameRunning = true;
        this.score = 0;
        this.consecutiveKills = 0;
        this.currentScoreMultiplier = 1;
        
        this.player = new Player(gameCanvasWidth / 2 - 15, gameCanvasHeight - 50);
        this.player.health = 3;

        this.em.reset();
        
        this.enemySpawnTimer = 0;
        this.difficultyTimer = 0;
        this.enemySpawnInterval = baseEnemySpawnInterval;
        this.originalEnemySpawnInterval = baseEnemySpawnInterval;
        this.starSpawnTimer = 0;
        this.planetSpawnTimer = 0;
        this.screenFlashTimer = 0;
        this.randomShieldSpawnTimer = 0;
        this.bossActive = false;
        this.canSpawnBoss = true;
        this.bossSpawnDifficultyThreshold = bossSpawnDifficultyThreshold;

        statsManager.resetCurrentStats();
        
        this.ui.hideOverlays();
        this.ui.updateScoreDisplay(this.score, this.currentScoreMultiplier);
        this.ui.updateHealthDisplay(this.player.health, 3);
        this.ui.updatePowerUpStatusDisplay(this.player, []);
        
        this.gameCanvas.classList.remove('rainbow-border-active', 'pan-shield-border-active');

        this.loop();
    }

    showStartScreen() {
        this.gameRunning = false;
        this.gameOver = false;
        this.consecutiveKills = 0;
        this.currentScoreMultiplier = 1;
        
        if (this.player) this.player.health = 3;
        this.ui.updateScoreDisplay(this.score, this.currentScoreMultiplier);
        this.ui.updateHealthDisplay(this.player ? this.player.health : 3, 3);
        this.ui.updatePowerUpStatusDisplay(this.player, []);
        this.ui.showStartScreen(this.gameCanvas);
        
        updateToggleTouchButtonText();

        this.em.reset();
        if (this.player) this.player.active = false;
        this.draw();
        if (showTouchControls) drawTouchControlsOnTheirCanvas();
    }

    endGame() {
        this.ui.showGameOverScreen(this.score, this.difficultyTimer, this.gameCanvas, false, false);
        const saveResult = statsManager.saveGame(this.score, this.difficultyTimer);
        if (saveResult.newHighScore && saveResult.gamesPlayed > 1) {
            document.getElementById('newHighScoreMessage').style.display = 'block';
        }
    }

    increaseDifficulty() {
        this.difficultyTimer++;
        if (!this.bossActive) {
            this.enemySpawnInterval = Math.max(minEnemySpawnInterval, baseEnemySpawnInterval - (this.difficultyTimer / 300));
        }
    }

    loop() {
        if (!this.gameRunning) return;
        if (this.gameOver) {
            if (!this.ui.messageOverlay.style.display || this.ui.messageOverlay.style.display === 'none') {
                this.endGame();
            }
            this.gameRunning = false;
            return;
        }

        this.starSpawnTimer++;
        if (this.starSpawnTimer >= starSpawnInterval) {
            this.em.spawnStar();
            this.starSpawnTimer = 0;
        }
        
        this.planetSpawnTimer++;
        if (this.planetSpawnTimer >= planetSpawnInterval) {
            this.em.spawnPlanet();
            this.planetSpawnTimer = 0;
        }

        this.randomShieldSpawnTimer++;
        if (this.randomShieldSpawnTimer >= randomShieldSpawnInterval) {
            this.em.spawnRandomShieldPowerUp(this.player);
            this.randomShieldSpawnTimer = 0;
        }

        if (!this.bossActive && this.canSpawnBoss && this.difficultyTimer >= this.bossSpawnDifficultyThreshold) {
            this.em.spawnBoss();
            this.bossActive = true;
            this.canSpawnBoss = false;
            this.originalEnemySpawnInterval = this.enemySpawnInterval;
            this.enemySpawnInterval = 999999;
        }

        this.em.updateAll(this.player);
        this.collision.checkCollisions(this.player);

        this.enemySpawnTimer++;
        if (this.enemySpawnTimer >= this.enemySpawnInterval && !this.bossActive) {
            this.em.spawnEnemy(this.bossActive);
            this.enemySpawnTimer = 0;
        }

        this.increaseDifficulty();
        
        if (this.screenFlashTimer > 0) this.screenFlashTimer--;
        processTouchInput();

        this.draw();
        if (showTouchControls) drawTouchControlsOnTheirCanvas();

        requestAnimationFrame(() => this.loop());
    }

    draw() {
        this.ctxGame.fillStyle = '#080E1B';
        this.ctxGame.fillRect(0, 0, gameCanvasWidth, gameCanvasHeight);

        this.em.drawAll(this.ctxGame, this.player);

        if (this.screenFlashTimer > 0) {
            const alpha = (this.screenFlashTimer / screenFlashDuration) * 0.5;
            this.ctxGame.fillStyle = `rgba(255, 0, 0, ${alpha})`;
            this.ctxGame.fillRect(0, 0, gameCanvasWidth, gameCanvasHeight);
        }
    }

    resizeCanvas() {
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        let availableHeight = viewportHeight - 100;
        if (showTouchControls) {
            availableHeight -= touchControlsHeight;
        }

        const aspectRatio = 4 / 3;
        let newGameCanvasWidth = Math.min(800, viewportWidth - 40);
        let newGameCanvasHeight = newGameCanvasWidth / aspectRatio;

        if (newGameCanvasHeight > availableHeight) {
            newGameCanvasHeight = availableHeight;
            newGameCanvasWidth = newGameCanvasHeight * aspectRatio;
        }

        this.gameCanvas.width = newGameCanvasWidth;
        this.gameCanvas.height = newGameCanvasHeight;
        setGameCanvasDimensions(newGameCanvasWidth, newGameCanvasHeight);
        this.touchControlsCanvas.width = newGameCanvasWidth;

        if (this.player) {
            this.player.x = Math.max(0, Math.min(this.player.x, gameCanvasWidth - this.player.width));
            this.player.y = Math.max(0, Math.min(this.player.y, gameCanvasHeight - this.player.height));
        }

        if (showTouchControls && !this.gameRunning) drawTouchControlsOnTheirCanvas();
        if (!this.gameRunning) this.draw();
    }

    setupEventListeners() {
        this.ui.restartButton.addEventListener('click', () => {
            if (!this.gameRunning || this.gameOver) this.init();
        });

        this.ui.titleScreenButton.addEventListener('click', () => this.showStartScreen());

        this.ui.statsButton.addEventListener('click', () => {
            this.ui.updateStatsUI(statsManager.getStats());
            this.ui.statsOverlay.style.display = 'flex';
            this.ui.messageOverlay.style.display = 'none';
        });

        // Other buttons similarly bound or migrated...
    }
}