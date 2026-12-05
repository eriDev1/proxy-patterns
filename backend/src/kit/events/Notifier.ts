type Listener<T> = (message: T) => void;

export class Notifier<T> {
  private readonly listeners = new Map<string, Set<Listener<T>>>();

  subscribe(recipient: string, listener: Listener<T>): () => void {
    const listeners = this.listeners.get(recipient) ?? new Set<Listener<T>>();
    listeners.add(listener);
    this.listeners.set(recipient, listeners);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) this.listeners.delete(recipient);
    };
  }

  notify(recipient: string, message: T): number {
    const listeners = this.listeners.get(recipient) ?? new Set<Listener<T>>();
    for (const listener of listeners) listener(message);
    return listeners.size;
  }
}
