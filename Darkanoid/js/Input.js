export const TOUCH_GAIN = 1.6;
export const SWIPE_UP_THRESHOLD_PX = 65;
export const SWIPE_MAX_DURATION_MS = 450;

export class Input {
    constructor(viewOrCanvas, options = {}) {
        this.canvas = viewOrCanvas;
        this.touchGain = options.touchGain ?? TOUCH_GAIN;

        this.keys = {
            right: false,
            left: false,
            a: false,
            d: false,
            space: false
        };

        this.pointerX = null;      // Absolute X for mouse
        this.paddleDeltaX = 0;     // Relative delta X for touch/pen
        this.drive = null;         // Active touch/pen drag state

        // Callbacks
        this.onSwipeUp = null;
        this.onLaunch = null;

        this._setupListeners();
    }

    _isInteractiveElement(target) {
        if (!target || typeof target.closest !== 'function') return false;
        return Boolean(target.closest('button, a, input, select, textarea, [data-interactive="true"]'));
    }

    _getRect() {
        if (this.canvas && typeof this.canvas.getBoundingClientRect === 'function') {
            const rect = this.canvas.getBoundingClientRect();
            if (rect && rect.width > 0) return rect;
        }
        const width = (this.canvas && this.canvas.width) || 400;
        const height = (this.canvas && this.canvas.height) || 600;
        return { left: 0, top: 0, width, height };
    }

    toLocalX(clientX) {
        const rect = this._getRect();
        const logicalWidth = (this.canvas && this.canvas.width) || rect.width || 400;
        const scaleX = logicalWidth / Math.max(1, rect.width);
        return (clientX - rect.left) * scaleX;
    }

    _ScaleDeltaX(deltaClientX) {
        const rect = this._getRect();
        const logicalWidth = (this.canvas && this.canvas.width) || rect.width || 400;
        const scaleX = logicalWidth / Math.max(1, rect.width);
        return deltaClientX * scaleX;
    }

    _setupListeners() {
        if (typeof document === 'undefined') return;

        document.addEventListener('keydown', (e) => this._keyDownHandler(e), false);
        document.addEventListener('keyup', (e) => this._keyUpHandler(e), false);

        document.addEventListener('pointerdown', (e) => this._pointerDownHandler(e), { passive: false });
        document.addEventListener('pointermove', (e) => this._pointerMoveHandler(e), { passive: false });
        document.addEventListener('pointerup', (e) => this._pointerUpHandler(e), { passive: false });
        document.addEventListener('pointercancel', (e) => this._pointerCancelHandler(e), { passive: false });

        // Desktop mousemove fallback when no pointer is pressed
        document.addEventListener('mousemove', (e) => this._mouseMoveHandler(e), false);
    }

    _keyDownHandler(e) {
        if (e.key === 'Right' || e.key === 'ArrowRight') {
            this.keys.right = true;
        } else if (e.key === 'Left' || e.key === 'ArrowLeft') {
            this.keys.left = true;
        } else if (e.code === 'Space' || e.key === ' ') {
            this.keys.space = true;
            if (this.onLaunch) {
                this.onLaunch();
                if (e.preventDefault) e.preventDefault();
            }
        } else if (e.key === 'a' || e.key === 'A') {
            this.keys.a = true;
        } else if (e.key === 'd' || e.key === 'D') {
            this.keys.d = true;
        }
    }

    _keyUpHandler(e) {
        if (e.key === 'Right' || e.key === 'ArrowRight') {
            this.keys.right = false;
        } else if (e.key === 'Left' || e.key === 'ArrowLeft') {
            this.keys.left = false;
        } else if (e.key === 'a' || e.key === 'A') {
            this.keys.a = false;
        } else if (e.key === 'd' || e.key === 'D') {
            this.keys.d = false;
        } else if (e.code === 'Space' || e.key === ' ') {
            this.keys.space = false;
        }
    }

    _mouseMoveHandler(e) {
        if (this.drive && this.drive.pointerType !== 'mouse') return;
        const relativeX = this.toLocalX(e.clientX);
        const logicalWidth = (this.canvas && this.canvas.width) || 400;
        if (relativeX >= 0 && relativeX <= logicalWidth) {
            this.pointerX = relativeX;
        }
    }

    _pointerDownHandler(e) {
        if (this._isInteractiveElement(e.target)) return;

        const pointerType = e.pointerType || 'touch';
        if (pointerType === 'mouse') {
            this._mouseMoveHandler(e);
            return;
        }

        if (this.drive !== null) return;

        if (e.cancelable && typeof e.preventDefault === 'function') {
            e.preventDefault();
        }

        this.drive = {
            id: e.pointerId ?? 1,
            pointerType,
            startX: e.clientX,
            lastX: e.clientX,
            startY: e.clientY,
            lastY: e.clientY,
            startTime: Date.now()
        };

        if (e.target && typeof e.target.setPointerCapture === 'function' && e.pointerId !== undefined) {
            try {
                e.target.setPointerCapture(e.pointerId);
            } catch {
                // Ignore synthetic event capture errors in tests
            }
        }
    }

    _pointerMoveHandler(e) {
        const pointerType = e.pointerType || (this.drive ? this.drive.pointerType : 'mouse');
        if (pointerType === 'mouse') {
            this._mouseMoveHandler(e);
            return;
        }

        if (!this.drive) return;
        if (e.pointerId !== undefined && e.pointerId !== this.drive.id) return;

        if (e.cancelable && typeof e.preventDefault === 'function') {
            e.preventDefault();
        }

        const deltaClientX = e.clientX - this.drive.lastX;
        this.drive.lastX = e.clientX;
        this.drive.lastY = e.clientY;

        const scaledDelta = this._ScaleDeltaX(deltaClientX);
        this.paddleDeltaX += scaledDelta * this.touchGain;
    }

    _pointerUpHandler(e) {
        if (!this.drive) return;
        if (e.pointerId !== undefined && e.pointerId !== this.drive.id) return;

        const endY = e.clientY ?? this.drive.lastY;
        const deltaY = endY - this.drive.startY;
        const elapsed = Date.now() - this.drive.startTime;

        this.drive = null;

        if (deltaY <= -SWIPE_UP_THRESHOLD_PX && elapsed <= SWIPE_MAX_DURATION_MS) {
            if (this.onSwipeUp) this.onSwipeUp();
        }
    }

    _pointerCancelHandler(e) {
        if (!this.drive) return;
        if (e.pointerId !== undefined && e.pointerId !== this.drive.id) return;
        this.drive = null;
    }

    bindButton(btn, type, action) {
        if (!btn) return;

        const press = (e) => {
            if (e && e.cancelable && typeof e.preventDefault === 'function') {
                e.preventDefault();
            }
            btn.classList.add('is-pressed');
            if (type === 'state') this.keys[action] = true;
            if (type === 'action' && typeof action === 'function') action();
        };

        const release = (e) => {
            if (e && e.cancelable && typeof e.preventDefault === 'function') {
                e.preventDefault();
            }
            btn.classList.remove('is-pressed');
            if (type === 'state') this.keys[action] = false;
        };

        btn.addEventListener('pointerdown', press);
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointerleave', release);
        btn.addEventListener('pointercancel', release);

        if (type === 'click') {
            btn.addEventListener('click', (e) => {
                if (e && typeof e.preventDefault === 'function') e.preventDefault();
                if (typeof action === 'function') action();
            });
        }
    }
}
