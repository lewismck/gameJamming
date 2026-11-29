/**
 * Sequential, cancellable event-playback queue.
 * A run token is bumped on cancel() so in-flight animations or turn phases
 * from an abandoned run never mutate a newly started run (bug B6).
 */
export class Timeline {
    constructor(handlers = {}) {
        this.handlers = handlers;
        this._token = 0;
        this._timers = new Set();
    }

    get token() {
        return this._token;
    }

    isActive(token) {
        return token === this._token;
    }

    setHandlers(handlers) {
        this.handlers = handlers;
    }

    /** Cancel all pending waits/animations immediately. */
    cancel() {
        this._token += 1;
        for (const entry of this._timers) {
            clearTimeout(entry.id);
            entry.resolve(false);
        }
        this._timers.clear();
    }

    /** Wait ms for the given run token. Resolves true if elapsed, false if cancelled. */
    wait(ms, token = this._token) {
        if (!this.isActive(token)) return Promise.resolve(false);
        if (ms <= 0) return Promise.resolve(this.isActive(token));

        return new Promise((resolve) => {
            const entry = { id: null, resolve };
            entry.id = setTimeout(() => {
                this._timers.delete(entry);
                resolve(this.isActive(token));
            }, ms);
            this._timers.add(entry);
        });
    }

    /** Play an array of GameEvents in order. Returns false if cancelled mid-stream. */
    async play(events, token = this._token) {
        if (!events || events.length === 0) return this.isActive(token);
        for (const event of events) {
            if (!this.isActive(token)) return false;
            const handler = this.handlers[event.type];
            if (handler) {
                await handler(event, {
                    token,
                    wait: (ms) => this.wait(ms, token),
                    isCancelled: () => !this.isActive(token),
                });
            }
            if (!this.isActive(token)) return false;
        }
        return true;
    }
}
