// src/lib/fcm.svelte.ts

import { BaseSseService } from './baseService';
import type { SseMessage } from './api';

export type RemoteCommandName =
  | 'ping'
  | 'capture_device_state'
  | 'stop_all'
  | 'start_server'
  | 'stop_server';

export type ServerParam = 'RCLONE' | 'TUNA' | 'RSYNC' | 'CUSTOM';

export interface FcmTokenStatus {
  registered: boolean;
  deviceId?: string;
  deviceModel?: string | null;
  sdkInt?: number | null;
  syncedAt?: number;
}

const API_PATHS = {
  token: (apiBase: string) => `${apiBase}/fcm-token`,
  command: (apiBase: string) => `${apiBase}/command`,
} as const;

export class FcmService extends BaseSseService {
  status = $state<FcmTokenStatus | null>(null);
  isLoadingStatus = $state(false);
  activeCommand = $state<string | null>(null);
  lastSuccess = $state<string | null>(null);
  error = $state<string | null>(null);

  async init(): Promise<void> {
    await this.fetchStatus();
  }

  handleSseMessage(_msg: SseMessage): void {
    // future sse mesages...
  }

  async fetchStatus(): Promise<void> {
    this.isLoadingStatus = true;
    this.error = null;
    try {
      const res = await fetch(API_PATHS.token(this.apiBase));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.status = (await res.json()) as FcmTokenStatus;
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : 'Failed to load FCM status';
    } finally {
      this.isLoadingStatus = false;
    }
  }

  async deleteToken(): Promise<void> {
    this.isLoadingStatus = true;
    this.error = null;
    this.lastSuccess = null;
    try {
      const res = await fetch(API_PATHS.token(this.apiBase), {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.status = { registered: false };
      this.lastSuccess = 'FCM token removed';
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : 'Failed to remove FCM token';
    } finally {
      this.isLoadingStatus = false;
    }
  }

  async sendCommand(
    command: RemoteCommandName,
    param?: ServerParam,
  ): Promise<void> {
    const commandKey = param ? `${command}:${param}` : command;
    this.activeCommand = commandKey;
    this.error = null;
    this.lastSuccess = null;

    try {
      const res = await fetch(API_PATHS.command(this.apiBase), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(param ? { command, param } : { command }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status === 410) {
          this.status = { registered: false };
        }
        throw new Error(data.message || data.error || `Error ${res.status}`);
      }

      this.lastSuccess = `Command "${command}"${param ? ` (${param})` : ''} sent`;
    } catch (err) {
      this.error =
        err instanceof Error ? err.message : 'Failed to send command';
    } finally {
      this.activeCommand = null;
    }
  }

  override destroy(): void {
    this.status = null;
    this.error = null;
    this.lastSuccess = null;
  }
}
