
type Signal = 'SIGINT' | 'SIGTERM';
type Listener = NodeJS.SignalsListener;

const SIGNALS: Signal[] = ['SIGINT', 'SIGTERM'];

// Tracks the signal listeners added to the process after the last snapshot,
// so a test can call them, and remove them again so they never handle a real signal
export default class SignalListeners
{
    readonly #known = new Map<Signal, Listener[]>();

    snapshot(): void
    {
        SIGNALS.forEach(signal => this.#known.set(signal, this.#getListeners(signal)));
    }

    getAdded(signal: Signal): Listener[]
    {
        const known = this.#known.get(signal) ?? [];

        return this.#getListeners(signal).filter(listener => known.includes(listener) === false);
    }

    restore(): void
    {
        SIGNALS.forEach(signal => this.getAdded(signal).forEach(listener => process.removeListener(signal, listener)));
    }

    #getListeners(signal: Signal): Listener[]
    {
        // The process only registers signal listeners for these events
        return process.listeners(signal) as Listener[];
    }
}
