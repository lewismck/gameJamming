export class UIManager {
    constructor(gameState, input, setDifficultyCallback, startGameCallback, launchBallCallback) {
        this.gameState = gameState;
        this.input = input;

        // UI Elements
        this.startMenu = document.getElementById('start-menu');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.finalStatsElement = document.getElementById('final-stats');
        this.startButton = document.getElementById('start-button');
        this.restartButton = document.getElementById('restart-button');
        this.mainMenuButton = document.getElementById('main-menu-button');
        this.toggleTouchStart = document.getElementById('toggle-touch-start');
        this.toggleTouchOver = document.getElementById('toggle-touch-over');
        this.difficultyButtons = document.querySelectorAll('.difficulty-btn');

        // Mobile/Touch UI
        this.btnAngleLeft = document.getElementById('btn-angle-left');
        this.btnAngleRight = document.getElementById('btn-angle-right');
        this.btnLaunch = document.getElementById('btn-launch');

        this._setupEvents(setDifficultyCallback, startGameCallback, launchBallCallback);
        this._setupStateListeners();
    }

    _setupEvents(setDifficultyCallback, startGameCallback, launchBallCallback) {
        this.startButton.addEventListener('click', startGameCallback);
        this.restartButton.addEventListener('click', startGameCallback);
        this.mainMenuButton.addEventListener('click', () => {
            this.gameState.setGameState('MENU');
        });

        this.difficultyButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                setDifficultyCallback(btn.dataset.diff);
            });
        });

        const toggleHandler = () => {
            const enabled = this.input.toggleTouchControls();
            this.updateTouchToggleUI(enabled);
        };
        
        this.toggleTouchStart.addEventListener('click', toggleHandler);
        this.toggleTouchOver.addEventListener('click', toggleHandler);
        
        this.updateTouchToggleUI(this.input.touchControlsEnabled);

        if (this.input.bindButton) {
            this.input.bindButton(this.btnAngleLeft, 'state', 'a');
            this.input.bindButton(this.btnAngleRight, 'state', 'd');
            this.input.bindButton(this.btnLaunch, 'click', launchBallCallback);
        }
    }

    _setupStateListeners() {
        this.gameState.on('gameStateChanged', (state) => {
            if (state === 'MENU') {
                this.startMenu.style.display = 'flex';
                this.gameOverScreen.style.display = 'none';
            } else if (state === 'PLAYING') {
                this.startMenu.style.display = 'none';
                this.gameOverScreen.style.display = 'none';
            } else if (state === 'GAMEOVER') {
                this.startMenu.style.display = 'none';
                this.finalStatsElement.innerHTML = `
                    <div class="stat-row score-row">
                        <span class="stat-label">SCORE</span>
                        <span class="stat-value highlight">${this.gameState.score}</span>
                    </div>
                    <div class="stat-row">
                        <span class="stat-label">LEVEL</span>
                        <span class="stat-value">${this.gameState.level}</span>
                    </div>
                    <div class="stat-row">
                        <span class="stat-label">DIFFICULTY</span>
                        <span class="stat-value">${this.gameState.difficulty.toUpperCase()}</span>
                    </div>
                `;
                this.gameOverScreen.style.display = 'flex';
            }
            this.updateMobileControlsUI(false); // Reset/recheck mobile controls
        });

        this.gameState.on('difficultyChanged', (level) => {
            this.difficultyButtons.forEach(btn => {
                if (btn.dataset.diff === level) {
                    btn.classList.add('selected');
                } else {
                    btn.classList.remove('selected');
                }
            });
        });
    }

    updateTouchToggleUI(enabled) {
        const text = enabled ? "Touch Controls: ON" : "Touch Controls: OFF";
        this.toggleTouchStart.innerText = text;
        this.toggleTouchOver.innerText = text;
        this.updateMobileControlsUI(false); // Re-evaluate
    }

    updateMobileControlsUI(ballOnPaddle) {
        if (this.gameState.gameState === 'PLAYING' && ballOnPaddle && this.input.touchControlsEnabled) {
            this.btnAngleLeft.style.display = 'flex';
            this.btnAngleRight.style.display = 'flex';
            this.btnLaunch.style.display = 'flex';
        } else {
            this.btnAngleLeft.style.display = 'none';
            this.btnAngleRight.style.display = 'none';
            this.btnLaunch.style.display = 'none';
        }
    }

    drawScoreInfo(ctx, width) {
        ctx.font = '16px Arial';
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'left';
        ctx.fillText('Score: ' + this.gameState.score, 15, 17);
        ctx.textAlign = 'center';
        ctx.fillText('Level: ' + this.gameState.level, width / 2, 17);
        ctx.textAlign = 'right';
        ctx.fillText('Lives: ' + this.gameState.lives, width - 15, 17);
        ctx.textAlign = 'left';
    }
}
