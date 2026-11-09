import { CANVAS_MIN_WIDTH, CANVAS_MIN_HEIGHT, MAX_DPR } from './Config.js';

export class View {
    constructor(canvas, ctx = null) {
        this.canvas = canvas;
        this.ctx = ctx || (canvas && canvas.getContext ? canvas.getContext('2d') : null);
        this.dpr = 1;
        this.width = (canvas && canvas.width) || 800;
        this.height = (canvas && canvas.height) || 600;
    }

    resize(container, dprOverride = null) {
        let rawWidth = this.width;
        let rawHeight = this.height;

        if (container) {
            if (typeof container.getBoundingClientRect === 'function') {
                const rect = container.getBoundingClientRect();
                rawWidth = rect.width || container.clientWidth || rawWidth;
                rawHeight = rect.height || container.clientHeight || rawHeight;
            } else {
                rawWidth = container.clientWidth || container.width || rawWidth;
                rawHeight = container.clientHeight || container.height || rawHeight;
            }
        }

        const deviceDpr = dprOverride ?? (typeof window !== 'undefined' ? window.devicePixelRatio : 1) ?? 1;
        this.dpr = Math.min(Math.max(deviceDpr, 1), MAX_DPR);

        this.width = Math.max(Math.round(rawWidth), CANVAS_MIN_WIDTH);
        this.height = Math.max(Math.round(rawHeight), CANVAS_MIN_HEIGHT);

        if (this.canvas) {
            this.canvas.width = Math.round(this.width * this.dpr);
            this.canvas.height = Math.round(this.height * this.dpr);
            if (this.canvas.style) {
                this.canvas.style.width = `${this.width}px`;
                this.canvas.style.height = `${this.height}px`;
            }
        }

        if (this.ctx && typeof this.ctx.setTransform === 'function') {
            this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        }

        return { width: this.width, height: this.height, dpr: this.dpr };
    }

    getBoundingClientRect() {
        if (this.canvas && typeof this.canvas.getBoundingClientRect === 'function') {
            return this.canvas.getBoundingClientRect();
        }
        return { left: 0, top: 0, width: this.width, height: this.height };
    }
}
