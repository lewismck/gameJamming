import { ICONS } from './icons.js';

export class Overlays {
    constructor(doc = document) {
        this.doc = doc;
        this.mainMenu = doc.getElementById('main-menu-overlay');
        this.menuBestStats = doc.getElementById('menu-best-stats');
        this.gameLog = doc.getElementById('game-log-overlay');
        this.levelClear = doc.getElementById('level-complete-overlay');
        this.levelClearRewards = doc.getElementById('level-clear-rewards');
        this.relicPick = doc.getElementById('relic-pick-overlay');
        this.relicChoices = doc.getElementById('relic-choices');
        this.pathFork = doc.getElementById('path-fork-overlay');
        this.pathForkSub = doc.getElementById('path-fork-sub');
        this.pathForkChoices = doc.getElementById('path-fork-choices');
        this.gameOver = doc.getElementById('game-over-overlay');
        this.gameOverBanner = doc.getElementById('game-over-banner');
        this.gameOverStats = doc.getElementById('game-over-stats');
        this.gameOverSeed = doc.getElementById('game-over-seed');

        this.startBtn = doc.getElementById('start-game-btn');
        this.closeLogBtn = doc.getElementById('close-log-btn');
        this.mainMenuBtn = doc.getElementById('main-menu-btn');
        this.retrySeedBtn = doc.getElementById('retry-seed-btn');
        this.descendAgainBtn = doc.getElementById('descend-again-btn');
        this.viewGoLogBtn = doc.getElementById('view-go-log-btn');
    }

    bind(handlers) {
        this.startBtn?.addEventListener('click', handlers.onStart);
        this.closeLogBtn?.addEventListener('click', handlers.onCloseLog);
        this.mainMenuBtn?.addEventListener('click', handlers.onMainMenu);
        this.retrySeedBtn?.addEventListener('click', handlers.onRetrySeed);
        this.descendAgainBtn?.addEventListener('click', handlers.onDescendAgain);
        this.viewGoLogBtn?.addEventListener('click', handlers.onOpenLog);
    }

    updateMenuStats(stats) {
        if (!this.menuBestStats) return;
        const show = !!(stats && stats.runsPlayed > 0);
        this.menuBestStats.classList.toggle('hidden', !show);
        if (!show) return;
        this.menuBestStats.innerHTML = `
            <div class="stat-tile">
                <span class="k">BEST FL</span>
                <span class="v">${stats.bestFloor}</span>
            </div>
            <div class="stat-tile">
                <span class="k">BEST XP</span>
                <span class="v">${stats.bestXp}</span>
            </div>
            <div class="stat-tile">
                <span class="k">WINS</span>
                <span class="v">${ICONS.crown} ${stats.victories}</span>
            </div>
        `;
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

    showRelicChoices(relics, onPick) {
        if (!this.relicPick || !this.relicChoices) return;
        this.relicChoices.innerHTML = '';
        for (const relic of relics) {
            const btn = this.doc.createElement('button');
            btn.type = 'button';
            btn.className = 'px-btn relic-card';
            btn.dataset.relicId = relic.id;
            btn.innerHTML = `
                <span class="relic-card-icon">${ICONS[relic.icon] || ICONS.star}</span>
                <span class="relic-card-body">
                    <span class="relic-card-name">${relic.name}</span>
                    <span class="relic-card-desc">${relic.desc}</span>
                </span>
            `;
            btn.addEventListener('click', () => onPick?.(relic.id));
            this.relicChoices.appendChild(btn);
        }
        this.relicPick.classList.add('active');
    }

    hideRelicChoices() {
        this.relicPick?.classList.remove('active');
    }

    showPathFork(nextFloor, modifiers, onPick) {
        if (!this.pathFork || !this.pathForkChoices) return;
        if (this.pathForkSub) {
            this.pathForkSub.textContent = `Plot your route to Floor ${nextFloor}.`;
        }
        this.pathForkChoices.innerHTML = '';
        for (const mod of modifiers) {
            const btn = this.doc.createElement('button');
            btn.type = 'button';
            btn.className = 'px-btn door-card';
            btn.dataset.modifierId = mod.id;
            btn.innerHTML = `
                <span class="door-arch">${ICONS[mod.icon] || ICONS.stairs}</span>
                <span class="door-title">${mod.name}</span>
                <span class="door-tag tag-reward">+ ${mod.rewardTag}</span>
                <span class="door-tag tag-risk">! ${mod.riskTag}</span>
            `;
            btn.addEventListener('click', () => onPick?.(mod.id));
            this.pathForkChoices.appendChild(btn);
        }
        this.pathFork.classList.add('active');
    }

    hidePathFork() {
        this.pathFork?.classList.remove('active');
    }

    showGameOver({
        xp,
        dungeonsCleared,
        floor = dungeonsCleared + 1,
        kills = 0,
        seed = null,
        isNewBestXp = false,
        isNewBestFloor = false,
    }) {
        if (this.gameOverBanner) {
            this.gameOverBanner.classList.toggle('hidden', !(isNewBestXp || isNewBestFloor));
        }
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
                    <span class="k">KILLS</span>
                    <span class="v">${kills}</span>
                </div>
            `;
        }
        if (this.gameOverSeed) {
            this.gameOverSeed.classList.toggle('hidden', seed === null || seed === undefined);
            if (seed !== null && seed !== undefined) {
                this.gameOverSeed.innerHTML = `${ICONS.seed}<span>SEED ${seed}</span>`;
            }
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
        this.hideRelicChoices();
        this.hidePathFork();
        this.hideGameOver();
    }
}
