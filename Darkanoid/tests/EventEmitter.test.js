import { describe, it, expect, vi } from 'vitest';
import { EventEmitter } from '../js/EventEmitter.js';

describe('EventEmitter', () => {
    it('should register and emit events', () => {
        const emitter = new EventEmitter();
        const callback = vi.fn();
        
        emitter.on('testEvent', callback);
        emitter.emit('testEvent', { data: 123 });
        
        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledWith({ data: 123 });
    });

    it('should handle multiple listeners for the same event', () => {
        const emitter = new EventEmitter();
        const callback1 = vi.fn();
        const callback2 = vi.fn();
        
        emitter.on('testEvent', callback1);
        emitter.on('testEvent', callback2);
        emitter.emit('testEvent', 'payload');
        
        expect(callback1).toHaveBeenCalledWith('payload');
        expect(callback2).toHaveBeenCalledWith('payload');
    });

    it('should remove a listener', () => {
        const emitter = new EventEmitter();
        const callback = vi.fn();
        
        emitter.on('testEvent', callback);
        emitter.off('testEvent', callback);
        emitter.emit('testEvent');
        
        expect(callback).not.toHaveBeenCalled();
    });

    it('should not throw when emitting an event with no listeners', () => {
        const emitter = new EventEmitter();
        expect(() => emitter.emit('unknownEvent')).not.toThrow();
    });
});
