import { tileToClient } from '../render/layout.js';
import { TIMINGS } from '../config/timings.js';

export class Tooltip {
    constructor(boardWrap, canvas, getLayout) {
        this.boardWrap = boardWrap;
        this.canvas = canvas;
        this.getLayout = getLayout;
        this.el = document.getElementById('board-tooltip');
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
        this.el.style.top = `${Math.round(Math.max(8, relY - 6))}px`;
        this.el.classList.remove('hidden');
    }

    showMovePreview(tx, ty, preview) {
        this.hide();
        if (!this.el || !preview) return;
        this.el.classList.remove('info-tooltip');

        const moveSpan = document.createElement('span');
        moveSpan.textContent = `${preview.cost} movement`;
        this.el.appendChild(moveSpan);

        if (preview.damage > 0) {
            const dmgSpan = document.createElement('span');
            dmgSpan.className = 'damage-tooltip';
            dmgSpan.textContent = ` +${preview.damage} dmg`;
            this.el.appendChild(dmgSpan);
        }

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
