// src/lib/sharedText.svelte.ts

import { BaseSseService } from './baseService';
import type { SharedTextData, SharedTextUpdatedEvent, SseMessage } from './api';

const API_PATHS = {
  base: (apiBase: string) => `${apiBase}/shared-text`,
} as const;

export class SharedTextService extends BaseSseService {
  content = $state<string>('');
  updatedAt = $state<number | null>(null);
  isSaving = $state<boolean>(false);
  error = $state<string | null>(null);

  // unique ID of current tab to ignore self SSE echo
  #senderId = crypto.randomUUID();
  #saveTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    super();
  }

  async init(): Promise<void> {
    try {
      const res = await fetch(API_PATHS.base(this.apiBase));
      if (!res.ok) {
        throw new Error(`Server error: ${res.status} ${res.statusText}`);
      }
      const data: SharedTextData = await res.json();
      this.content = data.content ?? '';
      this.updatedAt = data.updatedAt ?? null;
    } catch (err) {
      console.error('Failed to load shared text:', err);
      this.error = 'Cannot load shared text';
    }
  }

  handleSseMessage(msg: SseMessage): void {
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'SHARED_TEXT_UPDATED') {
      const event = msg as SharedTextUpdatedEvent;
      // Ignore self message
      if (event.senderId === this.#senderId) return;

      this.content = event.content ?? '';
      this.updatedAt = event.updatedAt ?? Date.now();
    }
  }

  updateTextDebounced(newContent: string): void {
    this.content = newContent;
    if (this.#saveTimeout) {
      clearTimeout(this.#saveTimeout);
    }

    this.#saveTimeout = setTimeout(() => {
      this.saveText(newContent);
    }, 400);
  }

  async saveText(newContent: string): Promise<void> {
    this.isSaving = true;
    this.error = null;
    try {
      const res = await fetch(API_PATHS.base(this.apiBase), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: newContent,
          senderId: this.#senderId,
        }),
      });
      if (!res.ok) {
        throw new Error(`Server error: ${res.status} ${res.statusText}`);
      }
      const saved: SharedTextData = await res.json();
      this.updatedAt = saved.updatedAt;
    } catch (err) {
      console.error('Failed to save shared text:', err);
      this.error = 'Cannot save shared text';
    } finally {
      this.isSaving = false;
    }
  }

  async clearText(): Promise<void> {
    if (this.#saveTimeout) {
      clearTimeout(this.#saveTimeout);
      this.#saveTimeout = null;
    }

    this.content = '';
    this.isSaving = true;
    this.error = null;

    try {
      const url = new URL(API_PATHS.base(this.apiBase), window.location.origin);
      url.searchParams.set('senderId', this.#senderId);

      const res = await fetch(url.toString(), {
        method: 'DELETE',
      });

      if (!res.ok) {
        throw new Error(`Server error: ${res.status} ${res.statusText}`);
      }

      this.updatedAt = Date.now();
    } catch (err) {
      console.error('Failed to clear shared text:', err);
      this.error = 'Cannot clear shared text';
    } finally {
      this.isSaving = false;
    }
  }

  override destroy(): void {
    if (this.#saveTimeout) {
      clearTimeout(this.#saveTimeout);
      this.#saveTimeout = null;
    }
    super.destroy();
    this.error = null;
  }
}
