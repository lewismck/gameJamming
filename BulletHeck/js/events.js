// Simple pub/sub event bus for decoupling gameplay events from visual/HUD systems.
const listeners = new Map();

export function on(evt, fn) {
    let set = listeners.get(evt);
    if (!set) {
        set = new Set();
        listeners.set(evt, set);
    }
    set.add(fn);
    return () => off(evt, fn);
}

export function off(evt, fn) {
    listeners.get(evt)?.delete(fn);
}

export function emit(evt, payload) {
    const set = listeners.get(evt);
    if (!set) return;
    for (const fn of set) {
        fn(payload);
    }
}

export function clearEvents(evt) {
    if (evt) {
        listeners.delete(evt);
    } else {
        listeners.clear();
    }
}
