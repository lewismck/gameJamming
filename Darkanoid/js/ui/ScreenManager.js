import { formatDifficultyTag } from '../HighScores.js';
import { InitialsEntry } from './InitialsEntry.js';

export const ATTRACT_CYCLE_MS = 12000;
export const HISCORES_CYCLE_MS = 8000;
export const GAMEOVER_AUTO_ADVANCE_MS = 2800;

export class ScreenManager {
    constructor({
        gameState,
        highScores,
        controlDeck,
        onSelectDifficulty,
        onStartGame,
        onResumeGame,
        onReturnToAttract
    }) {
        this.gameState = gameState;
        this.highScores = highScores;
        this.controlDeck = controlDeck;
        this.onSelectDifficulty = onSelectDifficulty;
        this.onStartGame = onStartGame;
        this.onResumeGame = onResumeGame;
        this.onReturnToAttract = onReturnToAttract;

        this.lastRecordedRank = null;
        this.idleTimer = null;
        this.gameOverTimer = null;
        this.fromAttractCycle = false;

        this.screensRoot = document.getElementById('screens');
        this._ensureScreensDOM();

        this.initialsEntry = new InitialsEntry(
            document.getElementById('initials-entry-mount'),
            (initials) => this._handleInitialsConfirmed(initials)
        );

        this._bindEvents();
        this._bindLifecyclePause();
        this._syncToState(this.gameState.gameState);
    }

    _ensureScreensDOM() {
        if (!this.screensRoot) return;

        // Build all 6 arcade cabinet screen sections if not already present
        if (!this.screensRoot.querySelector('[data-screen="SELECT"]')) {
            this.screensRoot.innerHTML = `
                <section id="start-menu" class="screen-panel screen-panel--attract" data-screen="ATTRACT" aria-label="Title Attract Screen">
                    <p class="screen-kicker">COIN-OP VIDEO SYSTEM // 1984</p>
                    <p id="info-text" class="screen-sub">SHATTER THE PHOSPHOR WALL. DO NOT LET IT DESCEND.</p>
                    <button type="button" id="start-button" class="insert-coin-prompt">PRESS START</button>
                    <div id="attract-ticker" class="attract-ticker" aria-live="off"></div>
                    <div class="action-buttons-container">
                        <button type="button" id="attract-hiscores-btn" class="cabinet-cta cabinet-cta--secondary">HIGH SCORES</button>
                    </div>
                </section>

                <section id="select-screen" class="screen-panel" data-screen="SELECT" hidden aria-label="Select Mode">
                    <p class="screen-kicker">INSERTED 1 CREDIT</p>
                    <h2 class="screen-title">SELECT MODE</h2>
                    <div id="difficulty-selection" class="mode-cards">
                        <button type="button" class="mode-card difficulty-btn selected" data-diff="normal">
                            <span class="mode-card-title"><span>NORMAL</span><span>1.0X</span></span>
                            <span class="mode-card-desc">STANDARD VELOCITY // FULL V-CAPSULE PADDLE</span>
                        </button>
                        <button type="button" class="mode-card difficulty-btn" data-diff="fast">
                            <span class="mode-card-title"><span>FAST</span><span>1.4X</span></span>
                            <span class="mode-card-desc">HYPER BALL SPEED // RAPID WALL DESCENT</span>
                        </button>
                        <button type="button" class="mode-card difficulty-btn" data-diff="hardcore">
                            <span class="mode-card-title"><span>HARDCORE</span><span>1.4X+</span></span>
                            <span class="mode-card-desc">NARROW HAZARD RIG // RELENTLESS ADVANCE</span>
                        </button>
                    </div>
                    <div class="action-buttons-container">
                        <button type="button" id="select-launch-btn" class="cabinet-cta">LAUNCH MISSION</button>
                        <button type="button" id="select-back-btn" class="cabinet-cta cabinet-cta--secondary">BACK</button>
                    </div>
                </section>

                <section id="pause-screen" class="screen-panel" data-screen="PAUSED" hidden aria-label="Game Paused">
                    <p class="screen-kicker">SIGNAL HOLD</p>
                    <h2 class="screen-title">PAUSED</h2>
                    <button type="button" id="resume-button" class="insert-coin-prompt">TAP TO RESUME</button>
                    <div class="action-buttons-container">
                        <button type="button" id="pause-quit-btn" class="cabinet-cta cabinet-cta--secondary">QUIT TO TITLE</button>
                    </div>
                </section>

                <section id="game-over-screen" class="screen-panel" data-screen="GAMEOVER" hidden aria-label="Game Over">
                    <h2 id="game-over-text" class="screen-title screen-title--danger">GAME OVER</h2>
                    <div id="final-stats" class="stats-card"></div>
                    <div class="action-buttons-container">
                        <button type="button" id="gameover-next-btn" class="cabinet-cta" hidden>ENTER INITIALS</button>
                        <button type="button" id="restart-button" class="cabinet-cta">PLAY AGAIN</button>
                        <button type="button" id="main-menu-button" class="cabinet-cta cabinet-cta--secondary">MAIN MENU</button>
                    </div>
                </section>

                <section id="initials-screen" class="screen-panel" data-screen="INITIALS" hidden aria-label="High Score Initials Entry">
                    <p class="screen-kicker">TOP 10 RECORD ACHIEVED</p>
                    <h2 class="screen-title">IMMORTALIZE YOUR NAME</h2>
                    <p id="initials-score-banner" class="screen-sub"></p>
                    <div id="initials-entry-mount"></div>
                </section>

                <section id="hiscores-screen" class="screen-panel" data-screen="HISCORES" hidden aria-label="High Scores Table">
                    <p class="screen-kicker">HALL OF CHAMPIONS</p>
                    <h2 class="screen-title">HIGH SCORES</h2>
                    <div id="hiscore-list" class="hiscore-list" role="list"></div>
                    <div class="action-buttons-container">
                        <button type="button" id="hiscores-start-btn" class="cabinet-cta">PRESS START</button>
                        <button type="button" id="hiscores-back-btn" class="cabinet-cta cabinet-cta--secondary">TITLE</button>
                    </div>
                </section>
            `;
        }

        this.panels = {};
        this.screensRoot.querySelectorAll('[data-screen]').forEach(el => {
            this.panels[el.dataset.screen] = el;
        });
    }

    _bindEvents() {
        const byId = (id) => document.getElementById(id);

        const pressStart = () => {
            this._clearTimers();
            this.fromAttractCycle = false;
            this.gameState.setGameState('SELECT');
        };

        byId('start-button')?.addEventListener('click', pressStart);
        byId('hiscores-start-btn')?.addEventListener('click', pressStart);

        byId('attract-hiscores-btn')?.addEventListener('click', () => {
            this._clearTimers();
            this.fromAttractCycle = true;
            this.lastRecordedRank = null;
            this.gameState.setGameState('HISCORES');
        });

        byId('hiscores-back-btn')?.addEventListener('click', () => {
            this._clearTimers();
            if (this.onReturnToAttract) this.onReturnToAttract();
            else this.gameState.setGameState('ATTRACT');
        });

        byId('select-back-btn')?.addEventListener('click', () => {
            if (this.onReturnToAttract) this.onReturnToAttract();
            else this.gameState.setGameState('ATTRACT');
        });

        byId('select-launch-btn')?.addEventListener('click', () => {
            if (this.onStartGame) this.onStartGame(this.gameState.difficulty);
        });

        this.screensRoot?.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const diff = btn.dataset.diff;
                if (this.onSelectDifficulty) this.onSelectDifficulty(diff);
                if (this.onStartGame) this.onStartGame(diff);
            });
        });

        byId('resume-button')?.addEventListener('click', () => {
            if (this.onResumeGame) this.onResumeGame();
            else this.gameState.setGameState('PLAYING');
        });

        byId('pause-quit-btn')?.addEventListener('click', () => {
            if (this.onReturnToAttract) this.onReturnToAttract();
            else this.gameState.setGameState('ATTRACT');
        });

        byId('restart-button')?.addEventListener('click', () => {
            this._clearTimers();
            if (this.onStartGame) this.onStartGame(this.gameState.difficulty);
        });

        byId('main-menu-button')?.addEventListener('click', () => {
            this._clearTimers();
            if (this.onReturnToAttract) this.onReturnToAttract();
            else this.gameState.setGameState('ATTRACT');
        });

        byId('gameover-next-btn')?.addEventListener('click', () => {
            this._clearTimers();
            this.gameState.setGameState('INITIALS');
        });

        if (typeof document !== 'undefined') {
            this._boundKeyDown = (e) => this._handleGlobalKeyDown(e);
            document.addEventListener('keydown', this._boundKeyDown);
        }

        this.gameState.on('gameStateChanged', (state) => this._syncToState(state));
        this.gameState.on('difficultyChanged', (level) => {
            this.screensRoot?.querySelectorAll('.difficulty-btn').forEach(btn => {
                btn.classList.toggle('selected', btn.dataset.diff === level);
            });
        });
    }

    _bindLifecyclePause() {
        if (typeof document === 'undefined' || typeof window === 'undefined') return;

        this._boundVisibilityChange = () => {
            if (document.hidden && this.gameState.gameState === 'PLAYING') {
                this.gameState.setGameState('PAUSED');
            }
        };
        this._boundBlur = () => {
            if (this.gameState.gameState === 'PLAYING') {
                this.gameState.setGameState('PAUSED');
            }
        };

        document.addEventListener('visibilitychange', this._boundVisibilityChange);
        window.addEventListener('blur', this._boundBlur);
    }

    destroy() {
        this._clearTimers();
        if (this.initialsEntry) this.initialsEntry.close();
        if (typeof document !== 'undefined' && this._boundKeyDown) {
            document.removeEventListener('keydown', this._boundKeyDown);
        }
        if (typeof document !== 'undefined' && this._boundVisibilityChange) {
            document.removeEventListener('visibilitychange', this._boundVisibilityChange);
        }
        if (typeof window !== 'undefined' && this._boundBlur) {
            window.removeEventListener('blur', this._boundBlur);
        }
    }

    _handleGlobalKeyDown(e) {
        const state = this.gameState.gameState;

        if (state === 'ATTRACT') {
            if (e.key === 'Enter' || e.code === 'Space' || e.key === ' ') {
                e.preventDefault();
                this._clearTimers();
                this.gameState.setGameState('SELECT');
            }
        } else if (state === 'SELECT') {
            if (e.key === '1') {
                this.onSelectDifficulty?.('normal');
            } else if (e.key === '2') {
                this.onSelectDifficulty?.('fast');
            } else if (e.key === '3') {
                this.onSelectDifficulty?.('hardcore');
            } else if (e.key === 'Enter') {
                e.preventDefault();
                this.onStartGame?.(this.gameState.difficulty);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                this.onReturnToAttract ? this.onReturnToAttract() : this.gameState.setGameState('ATTRACT');
            }
        } else if (state === 'PLAYING') {
            if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
                e.preventDefault();
                this.gameState.setGameState('PAUSED');
            }
        } else if (state === 'PAUSED') {
            if (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || e.key === 'Enter' || e.code === 'Space') {
                e.preventDefault();
                this.onResumeGame ? this.onResumeGame() : this.gameState.setGameState('PLAYING');
            }
        }
    }

    _clearTimers() {
        if (this.idleTimer) {
            clearTimeout(this.idleTimer);
            this.idleTimer = null;
        }
        if (this.gameOverTimer) {
            clearTimeout(this.gameOverTimer);
            this.gameOverTimer = null;
        }
    }

    _syncToState(state) {
        this._clearTimers();

        if (!this.panels) return;

        Object.entries(this.panels).forEach(([key, panel]) => {
            const isTarget = key === state;
            panel.hidden = !isTarget;
            panel.style.display = isTarget ? 'flex' : 'none';
            if (isTarget) {
                panel.classList.remove('is-entering');
                // Trigger channel-switch class
                panel.classList.add('is-entering');
            }
        });

        if (state !== 'INITIALS' && this.initialsEntry) {
            this.initialsEntry.close();
        }

        if (state === 'ATTRACT') {
            this._renderAttractTicker();
            this.idleTimer = setTimeout(() => {
                if (this.gameState.gameState === 'ATTRACT') {
                    this.fromAttractCycle = true;
                    this.lastRecordedRank = null;
                    this.gameState.setGameState('HISCORES');
                }
            }, ATTRACT_CYCLE_MS);
        } else if (state === 'GAMEOVER') {
            this._renderGameOver();
        } else if (state === 'INITIALS') {
            this._openInitials();
        } else if (state === 'HISCORES') {
            this._renderHighScores();
            if (this.fromAttractCycle) {
                this.idleTimer = setTimeout(() => {
                    if (this.gameState.gameState === 'HISCORES') {
                        this.fromAttractCycle = false;
                        if (this.onReturnToAttract) this.onReturnToAttract();
                        else this.gameState.setGameState('ATTRACT');
                    }
                }, HISCORES_CYCLE_MS);
            }
        }

        this.updateMobileControlsUI(false);
    }

    _renderAttractTicker() {
        const tickerEl = document.getElementById('attract-ticker');
        if (!tickerEl || !this.highScores) return;

        const top3 = this.highScores.top(3);
        const text = top3
            .map((e, i) => `#${i + 1} ${e.initials} ${String(e.score).padStart(5, '0')}`)
            .join('  //  ');
        tickerEl.textContent = `TOP ACES:  ${text}`;
    }

    _renderGameOver() {
        const statsEl = document.getElementById('final-stats');
        const nextBtn = document.getElementById('gameover-next-btn');
        const restartBtn = document.getElementById('restart-button');
        const menuBtn = document.getElementById('main-menu-button');

        const score = this.gameState.score || 0;
        const isHigh = this.highScores ? this.highScores.qualifies(score) : false;

        if (statsEl) {
            statsEl.innerHTML = `
                <div class="stat-row score-row">
                    <span class="stat-label">FINAL SCORE</span>
                    <span class="stat-value highlight">${String(score).padStart(6, '0')}</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">STAGE REACHED</span>
                    <span class="stat-value">${String(this.gameState.level || 1).padStart(2, '0')}</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">BEST COMBO</span>
                    <span class="stat-value">x${this.gameState.bestCombo || 0}</span>
                </div>
                <div class="stat-row">
                    <span class="stat-label">MODE</span>
                    <span class="stat-value">${String(this.gameState.difficulty || 'normal').toUpperCase()}</span>
                </div>
            `;
        }

        if (isHigh) {
            if (nextBtn) nextBtn.hidden = false;
            if (restartBtn) restartBtn.hidden = true;
            if (menuBtn) menuBtn.hidden = true;

            this.gameOverTimer = setTimeout(() => {
                if (this.gameState.gameState === 'GAMEOVER') {
                    this.gameState.setGameState('INITIALS');
                }
            }, GAMEOVER_AUTO_ADVANCE_MS);
        } else {
            if (nextBtn) nextBtn.hidden = true;
            if (restartBtn) restartBtn.hidden = false;
            if (menuBtn) menuBtn.hidden = false;
        }
    }

    _openInitials() {
        const bannerEl = document.getElementById('initials-score-banner');
        if (bannerEl) {
            bannerEl.textContent = `SCORE ${String(this.gameState.score || 0).padStart(6, '0')} // ${formatDifficultyTag(this.gameState.difficulty)}`;
        }
        const defaultInitials = this.highScores ? this.highScores.getLastInitials() : 'AAA';
        this.initialsEntry.open(defaultInitials);
    }

    _handleInitialsConfirmed(initials) {
        if (this.highScores) {
            const res = this.highScores.record({
                initials,
                score: this.gameState.score,
                level: this.gameState.level,
                difficulty: this.gameState.difficulty
            });
            this.lastRecordedRank = res.rank;
        }
        this.fromAttractCycle = false;
        this.gameState.setGameState('HISCORES');
    }

    _renderHighScores() {
        const listEl = document.getElementById('hiscore-list');
        if (!listEl || !this.highScores) return;

        const entries = this.highScores.top(10);
        listEl.innerHTML = entries
            .map((entry, idx) => {
                const rank = idx + 1;
                const rankClass = rank <= 3 ? `hiscore-row--rank-${rank}` : '';
                const newClass = this.lastRecordedRank === rank ? 'is-new' : '';
                return `
                    <div class="hiscore-row ${rankClass} ${newClass}" role="listitem">
                        <span>#${String(rank).padStart(2, '0')}</span>
                        <span>${entry.initials}</span>
                        <span class="hiscore-score">${String(entry.score).padStart(6, '0')}</span>
                        <span class="hiscore-diff">${formatDifficultyTag(entry.difficulty)}</span>
                    </div>
                `;
            })
            .join('');
    }

    updateMobileControlsUI(ballOnPaddle) {
        if (this.controlDeck) {
            this.controlDeck.update(this.gameState.gameState === 'PLAYING', ballOnPaddle);
        }
    }
}
