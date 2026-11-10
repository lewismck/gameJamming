export class ControlDeck {
    constructor(input, launchBallCallback) {
        this.input = input;
        this.deckEl = document.getElementById('deck');
        this.hintEl = document.getElementById('deck-hint');
        this.serveControlsEl = document.getElementById('deck-serve-controls');
        this.btnAngleLeft = document.getElementById('btn-angle-left');
        this.btnAngleRight = document.getElementById('btn-angle-right');
        this.btnLaunch = document.getElementById('btn-launch');

        this._bindControls(launchBallCallback);
        this.update(false, false);
    }

    _bindControls(launchBallCallback) {
        if (this.deckEl) {
            const blockSelect = (e) => {
                if (e && e.cancelable && typeof e.preventDefault === 'function') {
                    e.preventDefault();
                }
            };
            this.deckEl.addEventListener('selectstart', blockSelect);
            this.deckEl.addEventListener('contextmenu', blockSelect);
        }

        if (!this.input || typeof this.input.bindButton !== 'function') return;

        this.input.bindButton(this.btnAngleLeft, 'state', 'a');
        this.input.bindButton(this.btnAngleRight, 'state', 'd');
        this.input.bindButton(this.btnLaunch, 'action', launchBallCallback);
    }

    update(isPlaying, ballOnPaddle) {
        const showServe = Boolean(isPlaying && ballOnPaddle);

        if (this.serveControlsEl) {
            this.serveControlsEl.classList.toggle('is-visible', showServe);
        }

        if (this.hintEl) {
            this.hintEl.style.opacity = showServe ? '0' : '1';
        }
    }
}
