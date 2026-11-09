export class Hud {
    constructor(gameState) {
        this.gameState = gameState;
        this.scoreEl = document.getElementById('hud-score');
        this.stageEl = document.getElementById('hud-stage');
        this.comboEl = document.getElementById('hud-combo');
        this.livesEl = document.getElementById('hud-lives');

        if (this.gameState) {
            this.gameState.on('stateUpdated', () => this.render());
        }
        this.render();
    }

    render() {
        if (!this.gameState) return;

        if (this.scoreEl) {
            const score = Math.max(0, Math.floor(this.gameState.score || 0));
            this.scoreEl.textContent = String(score).padStart(6, '0');
        }

        if (this.stageEl) {
            const stage = Math.max(1, Math.floor(this.gameState.level || 1));
            this.stageEl.textContent = `STAGE ${String(stage).padStart(2, '0')}`;
        }

        if (this.comboEl) {
            const combo = this.gameState.combo || 0;
            if (combo >= 5) {
                this.comboEl.textContent = `x${combo}`;
                this.comboEl.classList.add('is-active');
            } else {
                this.comboEl.classList.remove('is-active');
            }
        }

        if (this.livesEl) {
            const lives = Math.max(0, Math.floor(this.gameState.lives || 0));
            const maxPips = Math.min(lives, 5);
            let html = '';
            for (let i = 0; i < maxPips; i++) {
                html += '<span class="hud-life-pip" aria-hidden="true"></span>';
            }
            if (lives > 5) {
                html += `<span class="hud-life-pip--extra">+${lives - 5}</span>`;
            }
            this.livesEl.innerHTML = html;
            this.livesEl.setAttribute('aria-label', `${lives} lives remaining`);
        }
    }
}
