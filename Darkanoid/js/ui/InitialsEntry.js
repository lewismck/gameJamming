import { sanitizeInitials } from '../HighScores.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export class InitialsEntry {
    constructor(containerEl, onConfirm) {
        this.containerEl = containerEl;
        this.onConfirm = onConfirm;
        this.chars = ['A', 'A', 'A'];
        this.activeIndex = 0;
        this.active = false;

        this._boundKeyDown = (e) => this._handleKeyDown(e);
        this._setupDOM();
    }

    _setupDOM() {
        if (!this.containerEl) return;

        this.containerEl.innerHTML = `
            <div class="initials-wheel" role="group" aria-label="Enter 3-letter initials">
                ${[0, 1, 2].map(idx => `
                    <div class="initial-slot ${idx === 0 ? 'is-active' : ''}" data-slot="${idx}">
                        <button type="button" class="initial-step-btn" data-dir="up" data-slot="${idx}" aria-label="Previous letter slot ${idx + 1}">▲</button>
                        <div class="initial-char" data-char="${idx}" tabindex="0" role="spinbutton" aria-label="Initial ${idx + 1}">A</div>
                        <button type="button" class="initial-step-btn" data-dir="down" data-slot="${idx}" aria-label="Next letter slot ${idx + 1}">▼</button>
                    </div>
                `).join('')}
            </div>
            <div class="action-buttons-container">
                <button type="button" id="initials-confirm-btn" class="cabinet-cta">RECORD SCORE</button>
            </div>
        `;

        this.containerEl.querySelectorAll('.initial-step-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const slot = Number(btn.dataset.slot);
                const delta = btn.dataset.dir === 'up' ? -1 : 1;
                this.selectSlot(slot);
                this.stepChar(slot, delta);
            });
        });

        this.containerEl.querySelectorAll('.initial-slot').forEach(slotEl => {
            let startY = null;
            const slot = Number(slotEl.dataset.slot);

            slotEl.addEventListener('click', (e) => {
                if (e.target.closest('button')) return;
                this.selectSlot(slot);
            });

            slotEl.addEventListener('pointerdown', (e) => {
                if (e.target.closest('button')) return;
                startY = e.clientY;
                this.selectSlot(slot);
            });

            slotEl.addEventListener('pointerup', (e) => {
                if (startY === null) return;
                const dy = e.clientY - startY;
                startY = null;
                if (Math.abs(dy) >= 18) {
                    this.stepChar(slot, dy < 0 ? 1 : -1);
                }
            });
        });

        const confirmBtn = this.containerEl.querySelector('#initials-confirm-btn');
        if (confirmBtn) {
            confirmBtn.addEventListener('click', () => this.confirm());
        }
    }

    open(defaultInitials = 'AAA') {
        const clean = sanitizeInitials(defaultInitials);
        this.chars = clean.split('');
        this.activeIndex = 0;
        this.active = true;
        this._render();

        if (typeof document !== 'undefined') {
            document.addEventListener('keydown', this._boundKeyDown);
        }
    }

    close() {
        this.active = false;
        if (typeof document !== 'undefined') {
            document.removeEventListener('keydown', this._boundKeyDown);
        }
    }

    selectSlot(index) {
        this.activeIndex = Math.max(0, Math.min(2, index));
        this._render();
    }

    stepChar(index, delta) {
        const current = this.chars[index] || 'A';
        const pos = Math.max(0, ALPHABET.indexOf(current));
        const nextPos = (pos + delta + ALPHABET.length) % ALPHABET.length;
        this.chars[index] = ALPHABET[nextPos];
        this._render();
    }

    getValue() {
        return this.chars.join('');
    }

    confirm() {
        if (!this.active) return;
        const value = this.getValue();
        this.close();
        if (this.onConfirm) {
            this.onConfirm(value);
        }
    }

    _handleKeyDown(e) {
        if (!this.active) return;

        if (e.key === 'ArrowUp') {
            e.preventDefault();
            e.stopImmediatePropagation?.();
            this.stepChar(this.activeIndex, -1);
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            e.stopImmediatePropagation?.();
            this.stepChar(this.activeIndex, 1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            e.stopImmediatePropagation?.();
            this.selectSlot(this.activeIndex - 1);
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            e.stopImmediatePropagation?.();
            this.selectSlot(this.activeIndex + 1);
        } else if (e.key === 'Backspace') {
            e.preventDefault();
            e.stopImmediatePropagation?.();
            this.selectSlot(this.activeIndex - 1);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            e.stopImmediatePropagation?.();
            this.confirm();
        } else if (/^[a-zA-Z0-9]$/.test(e.key)) {
            e.preventDefault();
            e.stopImmediatePropagation?.();
            this.chars[this.activeIndex] = e.key.toUpperCase();
            if (this.activeIndex < 2) {
                this.activeIndex++;
            }
            this._render();
        }
    }

    _render() {
        if (!this.containerEl) return;
        this.containerEl.querySelectorAll('.initial-slot').forEach(slotEl => {
            const idx = Number(slotEl.dataset.slot);
            slotEl.classList.toggle('is-active', idx === this.activeIndex);
        });
        this.containerEl.querySelectorAll('.initial-char').forEach(charEl => {
            const idx = Number(charEl.dataset.char);
            charEl.textContent = this.chars[idx];
        });
    }
}
