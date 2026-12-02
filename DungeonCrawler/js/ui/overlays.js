import { ICONS } from './icons.js';

export class Overlays {
    constructor(doc = document) {
        this.doc = doc;
        this.mainMenu = doc.getElementById('main-menu-overlay');
        this.gameLog = doc.getElementById('game-log-overlay');
        this.levelClear = doc.getElementById('level-complete-overlay');
        this.levelClearRewards = doc.getElementById('level-clear-rewards');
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

    setLevelClearVisible(show, rewards = null) {
        if (show && this.levelClearRewards) {
            const xpAward = rewards?.xpAward ?? 100;
            const fbAward = rewards?.fireballAward ?? 1;
            this.levelClearRewards.innerHTML = `
                <div class="stat-tile">
                    <span class="k">XP BONUS</span>
                    <span class="v">${ICONS.star} +${xpAward}</span>
                </div>
                <div class="stat-tile">
                    <span class="k">SPELL</span>
                    <span class="v">${ICONS.fire} +${fbAward}</span>
                </div>
            `;
        }
        this.levelClear?.classList.toggle('active', show);
    }

    showGameOver({ xp, dungeonsCleared, floor = dungeonsCleared + 1 }) {
        if (this.gameOverStats) {
            this.gameOverStats.innerHTML = `
                <div class="stat-tile">
                    <span class="k">FLOOR</span>
                    <span class="v">${floor}</span>
                </div>
                <div class="stat-tile">
                    <span class="k">TOTAL XP</span>
                    <span class="v">${xp}</span>
                </div>
                <div class="stat-tile">
                    <span class="k">CLEARED</span>
                    <span class="v">${dungeonsCleared}</span>
                </div>
            `;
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
