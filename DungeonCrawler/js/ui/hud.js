import { PHASE } from '../core/GameState.js';

const PHASE_LABELS = {
    [PHASE.PLAYER]: 'Turn: Player',
    [PHASE.ENVIRONMENT]: 'Turn: Environment',
    [PHASE.ENEMY]: 'Turn: Enemy',
};

export class Hud {
    constructor(doc = document) {
        this.turnDisplay = doc.getElementById('turn-display');
        this.depthDisplay = doc.getElementById('depth-display');
        this.healthDisplay = doc.getElementById('health-display');
        this.movesDisplay = doc.getElementById('moves-left');
        this.moveBtn = doc.getElementById('move-btn');
        this.attackBtn = doc.getElementById('attack-btn');
        this.fireballBtn = doc.getElementById('fireball-btn');
        this.endTurnBtn = doc.getElementById('end-turn-btn');
        this.gameLogBtn = doc.getElementById('game-log-btn');
        this.tabBtns = Array.from(doc.querySelectorAll('.tab-btn'));
        this.doc = doc;
        this._flashTimer = null;
    }

    bind(handlers) {
        this.moveBtn?.addEventListener('click', handlers.onConfirmMove);
        this.attackBtn?.addEventListener('click', () => handlers.onWeaponClick('sword'));
        this.fireballBtn?.addEventListener('click', () => handlers.onWeaponClick('fireball'));
        this.endTurnBtn?.addEventListener('click', handlers.onEndTurn);
        this.gameLogBtn?.addEventListener('click', handlers.onOpenLog);
        for (const btn of this.tabBtns) {
            btn.addEventListener('click', () => handlers.onSwitchMode(btn.dataset.mode));
        }
    }

    render({
        state,
        mode,
        weapon,
        canAct,
        hasMoveTarget,
        hasAttackTarget,
    }) {
        if (this.turnDisplay) {
            this.turnDisplay.textContent = PHASE_LABELS[state.phase] || 'Turn: Player';
        }
        if (this.depthDisplay) {
            this.depthDisplay.textContent = `Depth: ${state.dungeonsCleared + 1} · XP: ${state.player.xp}`;
        }
        if (this.movesDisplay) {
            this.movesDisplay.textContent = `Moves: ${state.player.actions}`;
        }

        // Health pips (filled up to hp, empty outlines up to maxHp)
        if (this.healthDisplay) {
            this.healthDisplay.innerHTML = '';
            for (let i = 0; i < state.player.maxHp; i++) {
                const pip = this.doc.createElement('div');
                pip.className = i < state.player.hp ? 'health-pip' : 'health-pip empty-pip';
                this.healthDisplay.appendChild(pip);
            }
            const num = this.doc.createElement('span');
            num.className = 'health-number';
            num.textContent = `${state.player.hp}/${state.player.maxHp}`;
            this.healthDisplay.appendChild(num);
        }

        // Mode tabs
        for (const btn of this.tabBtns) {
            const active = btn.dataset.mode === mode;
            btn.classList.toggle('active', active);
            btn.disabled = !canAct;
        }

        // Action buttons
        const isMove = mode === 'move';
        this.moveBtn?.classList.toggle('hidden', !isMove);
        this.attackBtn?.classList.toggle('hidden', isMove);
        this.fireballBtn?.classList.toggle('hidden', isMove);

        if (this.moveBtn) {
            this.moveBtn.disabled = !canAct || !hasMoveTarget;
        }
        if (this.attackBtn) {
            this.attackBtn.classList.toggle('active-weapon', !isMove && weapon === 'sword');
            this.attackBtn.disabled = !canAct || (weapon === 'sword' && !hasAttackTarget);
        }
        if (this.fireballBtn) {
            this.fireballBtn.textContent = `Fireball ×${state.player.fireballCharges}`;
            this.fireballBtn.classList.toggle('active-weapon', !isMove && weapon === 'fireball');
            this.fireballBtn.disabled =
                !canAct ||
                (weapon === 'fireball' && (!hasAttackTarget || state.player.fireballCharges <= 0));
        }

        if (this.endTurnBtn) {
            this.endTurnBtn.disabled = !canAct;
            this.endTurnBtn.classList.toggle(
                'end-turn-btn-highlight',
                canAct && !state.player.hasActions(),
            );
        }
    }

    flashHealth() {
        if (!this.healthDisplay) return;
        this.healthDisplay.classList.remove('damage-flash');
        void this.healthDisplay.offsetWidth;
        this.healthDisplay.classList.add('damage-flash');
        clearTimeout(this._flashTimer);
        this._flashTimer = setTimeout(() => {
            this.healthDisplay.classList.remove('damage-flash');
        }, 400);
    }
}
