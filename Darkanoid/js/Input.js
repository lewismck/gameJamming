import { PADDLE_WIDTH } from './Config.js';

export class Input {
    constructor(canvas) {
        this.canvas = canvas;
        this.keys = {
            right: false,
            left: false,
            a: false,
            d: false,
            space: false
        };
        this.pointerX = null; // For mouse/touch absolute positioning
        this.touchControlsEnabled = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
        this.touchStartY = 0;

        // Callbacks
        this.onSwipeUp = null;
        this.onLaunch = null;

        this._setupListeners();
    }

    _setupListeners() {
        // Keyboard
        document.addEventListener('keydown', (e) => this._keyDownHandler(e), false);
        document.addEventListener('keyup', (e) => this._keyUpHandler(e), false);

        // Mouse
        document.addEventListener('mousemove', (e) => this._mouseMoveHandler(e), false);

        // Touch
        document.addEventListener('touchmove', (e) => this._touchMoveHandler(e), { passive: false });
        document.addEventListener('touchstart', (e) => {
            this._touchStartHandler(e);
            this._touchMoveHandler(e);
        }, { passive: false });
        document.addEventListener('touchend', (e) => this._touchEndHandler(e), { passive: false });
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
                e.preventDefault();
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
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const relativeX = (e.clientX - rect.left) * scaleX;

        if (relativeX > 0 && relativeX < this.canvas.width) {
            this.pointerX = relativeX;
        }
    }

    _touchStartHandler(e) {
        if (!this.touchControlsEnabled) return;
        this.touchStartY = e.changedTouches[0].clientY;
    }

    _touchMoveHandler(e) {
        if (!this.touchControlsEnabled) return;

        // Allow default behavior for buttons
        if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;

        e.preventDefault();

        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const touchX = e.touches[0].clientX;
        const relativeX = (touchX - rect.left) * scaleX;

        this.pointerX = relativeX;
    }

    _touchEndHandler(e) {
        if (!this.touchControlsEnabled) return;

        const touchEndY = e.changedTouches[0].clientY;
        const deltaY = touchEndY - this.touchStartY;

        // Swipe UP (negative delta)
        if (deltaY < -50) {
            if (this.onSwipeUp) this.onSwipeUp();
        }
    }

    toggleTouchControls() {
        this.touchControlsEnabled = !this.touchControlsEnabled;
        return this.touchControlsEnabled;
    }

    // Helper for UI buttons that affect game input state
    bindButton(btn, type, action) {
        if (!btn) return;

        const start = (e) => {
            e.preventDefault();
            if (type === 'state') this.keys[action] = true;
            if (type === 'action' && action) action();
        };
        const end = (e) => {
            e.preventDefault();
            if (type === 'state') this.keys[action] = false;
        };

        btn.addEventListener('mousedown', start);
        btn.addEventListener('mouseup', end);
        btn.addEventListener('mouseleave', end);
        btn.addEventListener('touchstart', start);
        btn.addEventListener('touchend', end);

        // For click-only buttons passed as 'click' type
        if (type === 'click') {
            const clickHandler = (e) => {
                // e.preventDefault(); // Sometimes needed, sometimes breaks clicks
                if (action) action();
            };
            btn.addEventListener('click', clickHandler);
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                if (action) action();
            });
        }
    }
}
