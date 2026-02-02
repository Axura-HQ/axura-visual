type Listener = (...args: unknown[]) => void;

export class SignalBus {
    private listeners: Map<string, Listener[]> = new Map();

    on(event: string, fn: Listener): this {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event)!.push(fn);
        return this;
    }

    off(event: string, fn: Listener): this {
        const list = this.listeners.get(event);
        if (!list) return this;

        const index = list.indexOf(fn);
        if (index !== -1) {
            list.splice(index, 1);
        }
        return this;
    }

    emit(event: string, ...args: unknown[]): boolean {
        const list = this.listeners.get(event);
        if (list && list.length > 0) {
            // Copy list to ensure safety if listeners are removed during emit
            [...list].forEach(fn => fn(...args));
            return true;
        }
        return false;
    }

    removeAllListeners(event?: string): this {
        if (event) {
            this.listeners.delete(event);
        } else {
            this.listeners.clear();
        }
        return this;
    }
}
