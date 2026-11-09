import { FIXED_STEP_MS, MAX_FRAME_DELTA_MS } from './Config.js';

export class Loop {
    constructor(updateFn, renderFn, stepMs = FIXED_STEP_MS) {
        this.updateFn = updateFn;
        this.renderFn = renderFn;
        this.stepMs = stepMs;
        this.acc = 0;
        this.lastTime = null;
        this.tick = 0;
        this.running = false;
        this.rafId = null;
        this._boundFrame = (now) => this._frame(now);
    }

    start() {
        if (this.running) return;
        this.running = true;
        this.lastTime = null;
        this.acc = 0;
        if (typeof requestAnimationFrame === 'function') {
            this.rafId = requestAnimationFrame(this._boundFrame);
        }
    }

    stop() {
        this.running = false;
        this.lastTime = null;
        if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    resetAccumulator() {
        this.acc = 0;
        this.lastTime = null;
    }

    step(deltaMs) {
        const clamped = Math.min(Math.max(0, deltaMs), MAX_FRAME_DELTA_MS);
        this.acc += clamped;
        let updates = 0;

        while (this.acc + 1e-9 >= this.stepMs) {
            this.tick++;
            this.updateFn(this.stepMs, this.tick);
            this.acc = Math.max(0, this.acc - this.stepMs);
            updates++;
        }

        const alpha = this.acc / this.stepMs;
        if (this.renderFn) {
            this.renderFn(alpha);
        }
        return updates;
    }

    _frame(now) {
        if (!this.running) return;
        if (this.lastTime === null) {
            this.lastTime = now;
            if (this.renderFn) this.renderFn(0);
        } else {
            const delta = now - this.lastTime;
            this.lastTime = now;
            this.step(delta);
        }
        if (this.running && typeof requestAnimationFrame === 'function') {
            this.rafId = requestAnimationFrame(this._boundFrame);
        }
    }
}
