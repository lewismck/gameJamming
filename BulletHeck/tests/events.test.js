import { describe, it, expect, beforeEach } from 'vitest';
import { on, off, emit, clearEvents } from '../js/events.js';

describe('Event Bus', () => {
    beforeEach(() => {
        clearEvents();
    });

    it('subscribes and receives emitted payloads', () => {
        const received = [];
        on('score:changed', (payload) => received.push(payload));
        emit('score:changed', { score: 100, multiplier: 2 });
        expect(received).toEqual([{ score: 100, multiplier: 2 }]);
    });

    it('supports unsubscribing via off() and returned disposer', () => {
        let count = 0;
        const handler = () => { count++; };
        const dispose = on('test:evt', handler);

        emit('test:evt');
        expect(count).toBe(1);

        dispose();
        emit('test:evt');
        expect(count).toBe(1);

        on('test:evt', handler);
        off('test:evt', handler);
        emit('test:evt');
        expect(count).toBe(1);
    });
});
