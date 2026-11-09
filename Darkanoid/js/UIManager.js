export class UIManager {
    constructor(gameState, input, setDifficultyCallback, startGameCallback, controlDeck) {
        this.gameState = gameState;
        this.input = input;
        this.controlDeck = controlDeck;

        // UI Elements
        this.startMenu = document.getElementById('start-menu');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.finalStatsElement = document.getElementById('final-stats');
        this.startButton = document.getElementById('start-button');
        this.restartButton = document.getElementById('restart-button');
        this.mainMenuButton = document.getElementById('main-menu-button');
        this.difficultyButtons = document.querySelectorAll('.difficulty-btn');

        this._setupEvents(setDifficultyCallback, startGameCallback);
        this._setupStateListeners();
    }

    _setupEvents(setDifficultyCallback, startGameCallback) {
        if (this.startButton) this.startButton.addEventListener('click', startGameCallback);
        if (this.restartButton) this.restartButton.addEventListener('click', startGameCallback);
        if (this.mainMenuButton) {
            this.mainMenuButton.addEventListener('click', () => {
                this.gameState.setGameState('MENU');
            });
        }

        this.difficultyButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                setDifficultyCallback(btn.dataset.diff);
            });
        });
    }

    _setupStateListeners() {
        this.gameState.on('gameStateChanged', (state) => {
            if (state === 'MENU') {
                if (this.startMenu) this.startMenu.style.display = 'flex';
                if (this.gameOverScreen) this.gameOverScreen.style.display = 'none';
            } else if (state === 'PLAYING') {
                if (this.startMenu) this.startMenu.style.display = 'none';
                if (this.gameOverScreen) this.gameOverScreen.style.display = 'none';
            } else if (state === 'GAMEOVER') {
                if (this.startMenu) this.startMenu.style.display = 'none';
                if (this.finalStatsElement) {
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
                }
                if (this.gameOverScreen) this.gameOverScreen.style.display = 'flex';
            }
            this.updateMobileControlsUI(false);
        });

        this.gameState.on('difficultyChanged', (level) => {
            this.difficultyButtons.forEach(btn => {
                btn.classList.toggle('selected', btn.dataset.diff === level);
            });
        });
    }

    updateMobileControlsUI(ballOnPaddle) {
        if (this.controlDeck) {
            this.controlDeck.update(this.gameState.gameState === 'PLAYING', ballOnPaddle);
        }
    }
}
