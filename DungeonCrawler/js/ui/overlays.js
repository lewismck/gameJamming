import { ICONS } from './icons.js';

export class Overlays {
    constructor(doc = document) {
        this.doc = doc;
        this.mainMenu = doc.getElementById('main-menu-overlay');
        this.menuBestStats = doc.getElementById('menu-best-stats');
        this.gameLog = doc.getElementById('game-log-overlay');
        this.levelClear = doc.getElementById('level-complete-overlay');
        this.levelClearTitle = doc.getElementById('level-complete-title');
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
        this.victory = doc.getElementById('victory-overlay');
        this.victoryCrown = doc.getElementById('victory-crown');
        this.victoryBanner = doc.getElementById('victory-banner');
        this.victoryStats = doc.getElementById('victory-stats');
        this.victorySeed = doc.getElementById('victory-seed');

        this.startBtn = doc.getElementById('start-game-btn');
        this.closeLogBtn = doc.getElementById('close-log-btn');
        this.mainMenuBtn = doc.getElementById('main-menu-btn');
        this.retrySeedBtn = doc.getElementById('retry-seed-btn');
        this.descendAgainBtn = doc.getElementById('descend-again-btn');
        this.viewGoLogBtn = doc.getElementById('view-go-log-btn');
        this.endlessBtn = doc.getElementById('endless-btn');
        this.victoryNewRunBtn = doc.getElementById('victory-new-run-btn');
        this.victoryMenuBtn = doc.getElementById('victory-menu-btn');
        this._relicGuardTimer = null;
        this._relicReady = true;
    }

    bind(handlers) {
        this.startBtn?.addEventListener('click', handlers.onStart);
        this.closeLogBtn?.addEventListener('click', handlers.onCloseLog);
        this.mainMenuBtn?.addEventListener('click', handlers.onMainMenu);
        this.retrySeedBtn?.addEventListener('click', handlers.onRetrySeed);
        this.descendAgainBtn?.addEventListener('click', handlers.onDescendAgain);
        this.viewGoLogBtn?.addEventListener('click', handlers.onOpenLog);
        this.endlessBtn?.addEventListener('click', handlers.onEndless);
        this.victoryNewRunBtn?.addEventListener('click', handlers.onVictoryNewRun);
        this.victoryMenuBtn?.addEventListener('click', handlers.onVictoryMenu);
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
        if (show && this.levelClearTitle) {
            this.levelClearTitle.textContent = rewards?.title || 'Dungeon Cleared';
        }
        if (show && this.levelClearRewards) {
            const xpAward = rewards?.xpAward ?? 0;
            const fbAward = rewards?.fireballAward ?? 1;
            const tiles = [];
            if (xpAward > 0) {
                tiles.push(`
                    <div class="stat-tile">
                        <span class="k">XP BONUS</span>
                        <span class="v">${ICONS.star} +${xpAward}</span>
                    </div>
                `);
            }
            tiles.push(`
                <div class="stat-tile">
                    <span class="k">SPELL</span>
                    <span class="v">${ICONS.fire} +${fbAward}</span>
                </div>
            `);
            this.levelClearRewards.innerHTML = tiles.join('');
        }
        this.levelClear?.classList.toggle('active', show);
    }

    showRelicChoices(relics, onPick, { guardMs = 0 } = {}) {
        if (!this.relicPick || !this.relicChoices) return;
        clearTimeout(this._relicGuardTimer);
        this._relicGuardTimer = null;
        this._relicReady = guardMs <= 0;
        this.relicPick.classList.toggle('guarding', guardMs > 0);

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
            btn.addEventListener('click', () => {
                if (!this._relicReady) return;
                onPick?.(relic.id);
            });
            this.relicChoices.appendChild(btn);
        }
        this.relicPick.classList.add('active');

        if (guardMs > 0) {
            this._relicGuardTimer = setTimeout(() => {
                this._relicReady = true;
                this.relicPick?.classList.remove('guarding');
                this._relicGuardTimer = null;
            }, guardMs);
        }
    }

    hideRelicChoices() {
        clearTimeout(this._relicGuardTimer);
        this._relicGuardTimer = null;
        this._relicReady = true;
        this.relicPick?.classList.remove('guarding');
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

    _populateEndStats({
        bannerEl,
        statsEl,
        seedEl,
        floor,
        xp,
        kills,
        seed,
        isNewBestXp,
        isNewBestFloor,
    }) {
        if (bannerEl) {
            bannerEl.classList.toggle('hidden', !(isNewBestXp || isNewBestFloor));
        }
        if (statsEl) {
            statsEl.innerHTML = `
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
        if (seedEl) {
            seedEl.classList.toggle('hidden', seed === null || seed === undefined);
            if (seed !== null && seed !== undefined) {
                seedEl.innerHTML = `${ICONS.seed}<span>SEED ${seed}</span>`;
            }
        }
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
        this._populateEndStats({
            bannerEl: this.gameOverBanner,
            statsEl: this.gameOverStats,
            seedEl: this.gameOverSeed,
            floor,
            xp,
            kills,
            seed,
            isNewBestXp,
            isNewBestFloor,
        });
        this.gameOver?.classList.add('active');
    }

    hideGameOver() {
        this.gameOver?.classList.remove('active');
    }

    showVictory({
        xp,
        dungeonsCleared,
        floor = dungeonsCleared + 1,
        kills = 0,
        seed = null,
        isNewBestXp = false,
        isNewBestFloor = false,
    }) {
        if (this.victoryCrown) {
            this.victoryCrown.innerHTML = ICONS.crown;
        }
        this._populateEndStats({
            bannerEl: this.victoryBanner,
            statsEl: this.victoryStats,
            seedEl: this.victorySeed,
            floor,
            xp,
            kills,
            seed,
            isNewBestXp,
            isNewBestFloor,
        });
        this.victory?.classList.add('active');
    }

    hideVictory() {
        this.victory?.classList.remove('active');
    }

    hideAll() {
        this.setMenuVisible(false);
        this.setLogVisible(false);
        this.setLevelClearVisible(false);
        this.hideRelicChoices();
        this.hidePathFork();
        this.hideGameOver();
        this.hideVictory();
    }
}
