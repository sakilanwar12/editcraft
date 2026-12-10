import type { EditorEventHandler, EditorEventMap, EditorEventName } from '../types';

export class EventEmitter {
  private listeners = new Map<EditorEventName, Set<(payload: never) => void>>();

  on<K extends EditorEventName>(event: K, handler: EditorEventHandler<K>): () => void {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    const set = this.listeners.get(event)!;
    set.add(handler as (payload: never) => void);
    return () => this.off(event, handler);
  }

  off<K extends EditorEventName>(event: K, handler: EditorEventHandler<K>): void {
    this.listeners.get(event)?.delete(handler as (payload: never) => void);
  }

  emit<K extends EditorEventName>(event: K, payload: EditorEventMap[K]): void {
    const handlers = this.listeners.get(event);
    if (!handlers) return;
    for (const handler of [...handlers]) {
      try {
        (handler as EditorEventHandler<K>)(payload);
      } catch (error) {
        // A consumer callback must never break editing.
        console.error(`[unieditor] "${event}" listener failed`, error);
      }
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
