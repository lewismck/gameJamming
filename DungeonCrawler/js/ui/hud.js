import { PHASE } from '../core/GameState.js';
import { getRelic } from '../core/relics.js';
import { ICONS } from './icons.js';

const PHASE_META = {
    [PHASE.PLAYER]: { label: 'YOUR TURN', icon: 'stairs' },
    [PHASE.ENVIRONMENT]: { label: 'TRAPS!', icon: 'warning' },
    [PHASE.ENEMY]: { label: 'ENEMIES!', icon: 'skull' },
};

export class Hud {
    constructor(doc = document) {
        this.doc = doc;
        this.depthBadge = doc.getElementById('depth-badge');
        this.xpBadge = doc.getElementById('xp-badge');
        this.turnDisplay = doc.getElementById('turn-display');

        this.healthDisplay = doc.getElementById('health-display');
        this.healthNumber = doc.getElementById('health-number');
        this.apDisplay = doc.getElementById('ap-display');
        this.movesDisplay = doc.getElementById('moves-left');
        this.portraitSlot = doc.getElementById('portrait-slot');
        this.relicShelf = doc.getElementById('relic-shelf');

        this.moveBtn = doc.getElementById('move-btn');
        this.attackBtn = doc.getElementById('attack-btn');
        this.bashBtn = doc.getElementById('bash-btn');
        this.fireballBtn = doc.getElementById('fireball-btn');
        this.endTurnBtn = doc.getElementById('end-turn-btn');
        this.gameLogBtn = doc.getElementById('game-log-btn');
        this._flashTimer = null;
        this._xpFlashTimer = null;
        this._selectedRelicId = null;
        this._lastRelics = [];

        this.relicShelf?.addEventListener('click', (e) => {
            const btn = e.target?.closest?.('[data-relic-id]');
            if (!btn) return;
            const id = btn.dataset.relicId;
            this._selectedRelicId = this._selectedRelicId === id ? null : id;
            this._renderRelicShelf(this._lastRelics);
        });
    }

    bind(handlers) {
        const selectSlot = (slot) => {
            if (handlers.onSelectSlot) {
                handlers.onSelectSlot(slot);
            } else if (slot === 'move') {
                handlers.onConfirmMove?.();
            } else {
                handlers.onWeaponClick?.(slot);
            }
        };

        this.moveBtn?.addEventListener('click', () => selectSlot('move'));
        this.attackBtn?.addEventListener('click', () => selectSlot('sword'));
        this.bashBtn?.addEventListener('click', () => selectSlot('bash'));
        this.fireballBtn?.addEventListener('click', () => selectSlot('fireball'));
        this.endTurnBtn?.addEventListener('click', handlers.onEndTurn);
        this.gameLogBtn?.addEventListener('click', handlers.onOpenLog);
    }

    render({
        state,
        mode,
        weapon,
        canAct,
        hasMoveTarget,
        hasAttackTarget,
    }) {
        // 1. Top RPG badges & Phase Herald
        if (this.depthBadge) {
            const modTag = state.floorModifier?.shortName ? `: ${state.floorModifier.shortName}` : '';
            this.depthBadge.innerHTML = `${ICONS.stairs}<span>FL ${state.dungeonsCleared + 1}${modTag}</span>`;
        }
        if (this.xpBadge) {
            const nextXp = state.player.nextLevelXp ?? 75;
            this.xpBadge.innerHTML = `${ICONS.star}<span>XP ${state.player.xp}/${nextXp}</span>`;
        }
        const owned = state.player.relics || [];
        this._lastRelics = [...owned];
        if (this._selectedRelicId && !owned.includes(this._selectedRelicId)) {
            this._selectedRelicId = null;
        }
        this._renderRelicShelf(owned);
        if (this.turnDisplay) {
            const meta = PHASE_META[state.phase] || PHASE_META[PHASE.PLAYER];
            this.turnDisplay.dataset.phase = state.phase;
            this.turnDisplay.innerHTML = `${ICONS[meta.icon]}<span>${meta.label}</span>`;
        }

        // 2. Vitals (Ruby heart pips & Cobalt AP gems)
        if (this.healthDisplay) {
            let html = '';
            for (let i = 0; i < state.player.maxHp; i++) {
                html += i < state.player.hp ? ICONS.heartFull : ICONS.heartEmpty;
            }
            this.healthDisplay.innerHTML = html;
        }
        if (this.healthNumber) {
            this.healthNumber.textContent = `HP ${state.player.hp}/${state.player.maxHp}`;
        }

        if (this.apDisplay) {
            const apSlots = Math.max(state.player.maxActions, state.player.actions);
            let html = '';
            for (let i = 0; i < apSlots; i++) {
                html += i < state.player.actions ? ICONS.apFull : ICONS.apEmpty;
            }
            this.apDisplay.innerHTML = html;
        }
        if (this.movesDisplay) {
            this.movesDisplay.textContent = `AP ${state.player.actions}/${state.player.maxActions}`;
        }

        // 3. L2 1-Row RPG Hotbar: [Move] [Sword] [Bash] [Fire xN]
        const canSpendAp = canAct && state.player.hasActions();
        const isMove = mode === 'move';
        const isSword = mode === 'attack' && weapon === 'sword';
        const isBash = mode === 'attack' && weapon === 'bash';
        const isFire = mode === 'attack' && weapon === 'fireball';

        if (this.moveBtn) {
            this.moveBtn.innerHTML = `${ICONS.boot}<span>${isMove && hasMoveTarget ? 'Step!' : 'Move'}</span>`;
            this.moveBtn.disabled = !canSpendAp;
            this.moveBtn.classList.toggle('selected-slot', isMove && canSpendAp);
            this.moveBtn.classList.toggle('ready-confirm', isMove && hasMoveTarget && canSpendAp);
        }

        if (this.attackBtn) {
            this.attackBtn.innerHTML = `${ICONS.sword}<span>${isSword && hasAttackTarget ? 'Strike!' : 'Sword'}</span>`;
            this.attackBtn.disabled = !canSpendAp;
            this.attackBtn.classList.toggle('selected-slot', isSword && canSpendAp);
            this.attackBtn.classList.toggle('ready-confirm', isSword && hasAttackTarget && canSpendAp);
        }

        if (this.bashBtn) {
            const bashReady = !state.player.bashUsed;
            const bashLabel = !bashReady ? 'Used' : isBash && hasAttackTarget ? 'Shove!' : 'Bash';
            this.bashBtn.innerHTML = `${ICONS.shield}<span>${bashLabel}</span>`;
            this.bashBtn.disabled = !canSpendAp || !bashReady;
            this.bashBtn.classList.toggle('selected-slot', isBash && canSpendAp && bashReady);
            this.bashBtn.classList.toggle('ready-confirm', isBash && hasAttackTarget && canSpendAp && bashReady);
        }

        if (this.fireballBtn) {
            const hasCharges = state.player.fireballCharges > 0;
            this.fireballBtn.innerHTML = `${ICONS.fire}<span>${
                isFire && hasAttackTarget ? 'Cast!' : `Fire x${state.player.fireballCharges}`
            }</span>`;
            this.fireballBtn.disabled = !canSpendAp || !hasCharges;
            this.fireballBtn.classList.toggle('selected-slot', isFire && canSpendAp && hasCharges);
            this.fireballBtn.classList.toggle('ready-confirm', isFire && hasAttackTarget && canSpendAp && hasCharges);
        }

        // 4. Bottom row: Log + End Turn
        if (this.gameLogBtn) {
            this.gameLogBtn.innerHTML = `${ICONS.scroll}<span>Log</span>`;
        }
        if (this.endTurnBtn) {
            this.endTurnBtn.innerHTML = `${ICONS.hourglass}<span>End Turn</span>`;
            this.endTurnBtn.disabled = !canAct;
            this.endTurnBtn.classList.toggle(
                'end-turn-btn-highlight',
                canAct && !state.player.hasActions(),
            );
        }
    }

    _renderRelicShelf(owned) {
        if (!this.relicShelf) return;
        this.relicShelf.classList.toggle('hidden', owned.length === 0);
        if (owned.length === 0) {
            this.relicShelf.innerHTML = '';
            return;
        }
        const pipsHtml = owned
            .map((id) => {
                const relic = getRelic(id);
                if (!relic) return '';
                const active = this._selectedRelicId === relic.id;
                const label = `${relic.name}: ${relic.desc}`;
                return `<button type="button" class="relic-pip${active ? ' active' : ''}" data-relic-id="${relic.id}" title="${label}" aria-label="${label}" aria-pressed="${active}">${
                    ICONS[relic.icon] || ICONS.star
                }</button>`;
            })
            .join('');
        const selected = this._selectedRelicId ? getRelic(this._selectedRelicId) : null;
        const inspectHtml = selected
            ? `<div class="relic-inspect"><strong>${selected.name}:</strong> ${selected.desc}</div>`
            : '';
        this.relicShelf.innerHTML = `<div class="relic-pips-row">${pipsHtml}</div>${inspectHtml}`;
    }

    flashXp() {
        if (!this.xpBadge) return;
        this.xpBadge.classList.remove('xp-flash');
        void this.xpBadge.offsetWidth;
        this.xpBadge.classList.add('xp-flash');
        clearTimeout(this._xpFlashTimer);
        this._xpFlashTimer = setTimeout(() => {
            this.xpBadge.classList.remove('xp-flash');
        }, 650);
    }

    flashHealth() {
        const target = this.portraitSlot || this.healthDisplay;
        if (!target) return;
        target.classList.remove('damage-flash');
        void target.offsetWidth;
        target.classList.add('damage-flash');
        clearTimeout(this._flashTimer);
        this._flashTimer = setTimeout(() => {
            target.classList.remove('damage-flash');
        }, 400);
    }
}
