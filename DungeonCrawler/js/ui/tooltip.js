import { tileToClient } from '../render/layout.js';
import { TIMINGS } from '../config/timings.js';
import { ICONS } from './icons.js';

export class Tooltip {
    constructor(boardWrap, canvas, getLayout, doc = document) {
        this.boardWrap = boardWrap;
        this.canvas = canvas;
        this.getLayout = getLayout;
        this.el = doc.getElementById('board-tooltip');
        this._timer = null;
    }

    hide() {
        clearTimeout(this._timer);
        this._timer = null;
        if (this.el) {
            this.el.classList.add('hidden');
            this.el.innerHTML = '';
        }
    }

    _positionAtTile(tx, ty) {
        if (!this.el || !this.boardWrap || !this.canvas) return;
        const wrapRect = this.boardWrap.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();
        const pos = tileToClient(tx, ty, canvasRect, this.getLayout());

        const relX = pos.centerX - wrapRect.left;
        const relY = pos.top - wrapRect.top;
        this.el.style.left = `${Math.round(relX)}px`;
        this.el.style.top = `${Math.round(Math.max(12, relY - 8))}px`;
        this.el.classList.remove('hidden');
    }

    showMovePreview(tx, ty, preview) {
        this.hide();
        if (!this.el || !preview) return;
        this.el.classList.remove('info-tooltip');

        const stepLabel = preview.cost === 1 ? '1 step' : `${preview.cost} steps`;
        let html = `${ICONS.boot}<span>${stepLabel}</span>`;
        if (preview.damage > 0) {
            html += `${ICONS.warning}<span class="damage-tooltip">+${preview.damage} dmg</span>`;
        }
        if (preview.fatalFire) {
            html += `${ICONS.warning}<span class="damage-tooltip">FATAL!</span>`;
        } else if (preview.spikeDanger) {
            html += `${ICONS.warning}<span class="damage-tooltip">SPIKES!</span>`;
        }
        this.el.innerHTML = html;

        this._positionAtTile(tx, ty);
    }

    showInfo(tx, ty, text, durationMs = TIMINGS.tooltipMs) {
        this.hide();
        if (!this.el || !text) return;
        this.el.classList.add('info-tooltip');
        this.el.textContent = text;
        this._positionAtTile(tx, ty);

        this._timer = setTimeout(() => {
            this.hide();
        }, durationMs);
    }
}
