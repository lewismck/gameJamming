export class Overlays {
    constructor(doc = document) {
        this.mainMenu = doc.getElementById('main-menu-overlay');
        this.gameLog = doc.getElementById('game-log-overlay');
        this.levelClear = doc.getElementById('level-complete-overlay');
        this.gameOver = doc.getElementById('game-over-overlay');
        this.gameOverStats = doc.getElementById('game-over-stats');

        this.startBtn = doc.getElementById('start-game-btn');
        this.closeLogBtn = doc.getElementById('close-log-btn');
        this.mainMenuBtn = doc.getElementById('main-menu-btn');
        this.descendAgainBtn = doc.getElementById('descend-again-btn');
        this.viewGoLogBtn = doc.getElementById('view-go-log-btn');
    }

    bind(handlers) {
        this.startBtn?.addEventListener('click', handlers.onStart);
        this.closeLogBtn?.addEventListener('click', handlers.onCloseLog);
        this.mainMenuBtn?.addEventListener('click', handlers.onMainMenu);
        this.descendAgainBtn?.addEventListener('click', handlers.onDescendAgain);
        this.viewGoLogBtn?.addEventListener('click', handlers.onOpenLog);
    }

    setMenuVisible(show) {
        this.mainMenu?.classList.toggle('active', show);
    }

    setLogVisible(show) {
        this.gameLog?.classList.toggle('active', show);
    }

    setLevelClearVisible(show) {
        this.levelClear?.classList.toggle('active', show);
    }

    showGameOver({ xp, dungeonsCleared }) {
        if (this.gameOverStats) {
            this.gameOverStats.innerHTML = '';
            const p1 = document.createElement('p');
            p1.textContent = `Total XP: ${xp}`;
            const p2 = document.createElement('p');
            p2.textContent = `Dungeons Cleared: ${dungeonsCleared}`;
            this.gameOverStats.append(p1, p2);
        }
        this.gameOver?.classList.add('active');
    }

    hideGameOver() {
        this.gameOver?.classList.remove('active');
    }

    hideAll() {
        this.setMenuVisible(false);
        this.setLogVisible(false);
        this.setLevelClearVisible(false);
        this.hideGameOver();
    }
}
