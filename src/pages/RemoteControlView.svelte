<script lang="ts">
  import type {
    FcmService,
    RemoteCommandName,
    ServerParam,
  } from "../lib/fcm.svelte";

  interface Props {
    fcmService: FcmService;
  }

  let { fcmService }: Props = $props();

  const SERVERS: { id: ServerParam; label: string; desc: string }[] = [
    { id: "RCLONE", label: "Rclone", desc: "Cloud storage sync" },
    { id: "TUNA", label: "Tuna", desc: "Secure tunnel" },
    { id: "RSYNC", label: "Rsync", desc: "File transfer daemon" },
    { id: "CUSTOM", label: "Custom", desc: "User-defined service" },
  ];

  const QUICK_ACTIONS: {
    command: RemoteCommandName;
    label: string;
    danger?: boolean;
  }[] = [
    { command: "ping", label: "Ping Device" },
    { command: "capture_device_state", label: "Sync State" },
    { command: "stop_all", label: "Stop All Servers", danger: true },
  ];

  function formatDate(ts?: number): string {
    if (!ts) return "—";
    const date = new Date(ts);
    return Number.isNaN(date.getTime())
      ? "—"
      : date.toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
  }

  let isBusy = $derived(fcmService.activeCommand !== null);
  let isRegistered = $derived(Boolean(fcmService.status?.registered));
</script>

<div class="fcm-wrapper">
  <!-- FCM token status -->
  <section class="panel">
    <div class="panel-header">
      <div class="header-title">
        <svg
          class="header-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        <h2>FCM Connection</h2>
        {#if fcmService.status}
          <span class="badge {isRegistered ? 'badge-ok' : 'badge-off'}">
            <span class="status-dot"></span>
            {isRegistered ? "Registered" : "Not Registered"}
          </span>
        {/if}
      </div>

      <div class="header-actions">
        <button
          type="button"
          class="btn-secondary"
          disabled={fcmService.isLoadingStatus}
          onclick={() => fcmService.fetchStatus()}
        >
          <svg
            class="icon {fcmService.isLoadingStatus ? 'spin' : ''}"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
          Refresh
        </button>

        {#if isRegistered}
          <button
            type="button"
            class="btn-secondary btn-danger-hover"
            disabled={fcmService.isLoadingStatus}
            onclick={() => fcmService.deleteToken()}
          >
            Unregister
          </button>
        {/if}
      </div>
    </div>

    {#if fcmService.isLoadingStatus && !fcmService.status}
      <div class="empty-state">Checking device registration...</div>
    {:else if isRegistered && fcmService.status}
      <div class="device-grid">
        <div class="info-card">
          <span class="info-label">Device Model</span>
          <span class="info-value">
            {fcmService.status.deviceModel || "Unknown Device"}
          </span>
        </div>
        <div class="info-card">
          <span class="info-label">Android SDK</span>
          <span class="info-value mono">
            {fcmService.status.sdkInt ? `API ${fcmService.status.sdkInt}` : "—"}
          </span>
        </div>
        <div class="info-card">
          <span class="info-label">Last Synced</span>
          <span class="info-value">
            {formatDate(fcmService.status.syncedAt)}
          </span>
        </div>
      </div>
    {:else}
      <div class="empty-state">
        <p>No active FCM token found.</p>
        <span>Open the companion Android app to register this device.</span>
      </div>
    {/if}
  </section>

  <!-- Commands control -->
  <section class="panel">
    <div class="panel-header">
      <div class="header-title">
        <svg
          class="header-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="4 17 10 11 4 5" />
          <line x1="12" y1="19" x2="20" y2="19" />
        </svg>
        <h2>Remote Commands</h2>
      </div>
    </div>

    {#if fcmService.error}
      <div class="banner banner-error" role="alert">
        <svg
          class="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span>{fcmService.error}</span>
      </div>
    {:else if fcmService.lastSuccess}
      <div class="banner banner-success">
        <svg
          class="icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
        <span>{fcmService.lastSuccess}</span>
      </div>
    {/if}

    <div class="section-block">
      <h3>Device Actions</h3>
      <div class="actions-row">
        {#each QUICK_ACTIONS as item}
          <button
            type="button"
            class="cmd-btn {item.danger ? 'danger push-right' : 'neutral'}"
            disabled={!isRegistered || isBusy}
            onclick={() => fcmService.sendCommand(item.command)}
          >
            {#if item.command === "ping"}
              <svg
                class="icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
              </svg>
            {:else if item.command === "capture_device_state"}
              <svg
                class="icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                <line x1="12" y1="18" x2="12.01" y2="18" />
              </svg>
            {:else if item.danger}
              <svg
                class="icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            {/if}
            {fcmService.activeCommand === item.command
              ? "Sending..."
              : item.label}
          </button>
        {/each}
      </div>
    </div>

    <div class="section-block servers-block">
      <h3>Servers Control</h3>
      <div class="servers-list">
        {#each SERVERS as srv}
          {@const starting =
            fcmService.activeCommand === `start_server:${srv.id}`}
          {@const stopping =
            fcmService.activeCommand === `stop_server:${srv.id}`}
          <div class="server-row">
            <div class="server-info">
              <div class="server-name">
                <span class="srv-title">{srv.label}</span>
                <span class="srv-code">{srv.id}</span>
              </div>
              <span class="srv-desc">{srv.desc}</span>
            </div>

            <div class="server-actions">
              <button
                type="button"
                class="cmd-btn accent fixed-w"
                disabled={!isRegistered || isBusy}
                onclick={() => fcmService.sendCommand("start_server", srv.id)}
              >
                {#if !starting}
                  <svg class="icon-sm" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="6 4 20 12 6 20 6 4" />
                  </svg>
                {/if}
                {starting ? "..." : "Start"}
              </button>
              <button
                type="button"
                class="cmd-btn danger fixed-w"
                disabled={!isRegistered || isBusy}
                onclick={() => fcmService.sendCommand("stop_server", srv.id)}
              >
                {#if !stopping}
                  <svg class="icon-sm" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="6" y="6" width="12" height="12" rx="1.5" />
                  </svg>
                {/if}
                {stopping ? "..." : "Stop"}
              </button>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </section>
</div>

<style>
  .fcm-wrapper {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
    max-width: 850px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
      Helvetica, Arial, sans-serif;
    color: #444;
  }
  .panel {
    background: #ffffff;
    padding: 18px 20px;
    border-radius: 12px;
    box-sizing: border-box;
    border: 1px solid #e5e5ea;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
  }
  .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    min-height: 28px;
    gap: 12px;
    flex-wrap: wrap;
  }
  .header-title {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .header-icon {
    width: 16px;
    height: 16px;
    color: #007acc;
    flex-shrink: 0;
  }
  .header-actions {
    display: flex;
    gap: 6px;
  }
  h2 {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 600;
    color: #222;
  }
  h3 {
    margin: 0 0 10px 0;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #8e8e93;
  }
  /* Badges */
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.72rem;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 6px;
  }
  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }
  .badge-ok {
    background: #f0f7ff;
    color: #007acc;
    box-shadow: inset 0 0 0 1px rgba(0, 122, 204, 0.15);
  }
  .badge-ok .status-dot {
    background: #007acc;
  }
  .badge-off {
    background: #f5f5f7;
    color: #8e8e93;
  }
  .badge-off .status-dot {
    background: #aeaeab;
  }
  /* Header buttons (matching clear-all-btn in Clipboard) */
  .btn-secondary {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: #f5f5f7;
    border: 1px solid #e5e5ea;
    border-radius: 6px;
    padding: 5px 10px;
    font-size: 0.78rem;
    font-weight: 500;
    color: #666;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .btn-secondary:hover:not(:disabled) {
    background: #e9edf3;
    border-color: #d1d5db;
    color: #007acc;
  }
  .btn-danger-hover:hover:not(:disabled) {
    background: #ffebee;
    border-color: #ffcdd2;
    color: #f44336;
  }
  /* Device Info Grid */
  .device-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 10px;
  }
  .info-card {
    background: #fafafa;
    border: 1px solid #e5e5ea;
    border-radius: 8px;
    padding: 11px 14px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .info-label {
    font-size: 0.73rem;
    color: #8e8e93;
  }
  .info-value {
    font-size: 0.88rem;
    font-weight: 500;
    color: #222;
  }
  .mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas,
      monospace;
    font-size: 0.84rem;
  }
  /* Banners */
  .banner {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    border-radius: 8px;
    font-size: 0.82rem;
    margin-bottom: 16px;
  }
  .banner-error {
    background: #fef2f2;
    color: #b91c1c;
    border: 1px solid #fecaca;
    border-left: 3px solid #ef4444;
  }
  .banner-success {
    background: #f8fbff;
    color: #007acc;
    border: 1px solid rgba(0, 122, 204, 0.25);
    border-left: 3px solid #007acc;
  }
  /* Actions */
  .actions-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .push-right {
    margin-left: auto;
  }
  @media (max-width: 540px) {
    .push-right {
      margin-left: 0;
    }
  }
  /* Servers List */
  .servers-block {
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid #f2f2f7;
  }
  .servers-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .server-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #fafafa;
    border: 1px solid #e5e5ea;
    border-radius: 8px;
    padding: 10px 14px;
    transition: background-color 0.2s ease;
  }
  .server-row:hover {
    background: #f5f5f7;
  }
  .server-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .server-name {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .srv-title {
    font-size: 0.88rem;
    font-weight: 500;
    color: #222;
  }
  .srv-code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas,
      monospace;
    font-size: 0.7rem;
    color: #8e8e93;
    background: #ffffff;
    border: 1px solid #e5e5ea;
    padding: 1px 6px;
    border-radius: 4px;
  }
  .srv-desc {
    font-size: 0.76rem;
    color: #718096;
  }
  .server-actions {
    display: flex;
    gap: 6px;
  }
  /* Command Buttons */
  .cmd-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border-radius: 6px;
    padding: 6px 12px;
    font-size: 0.8rem;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .cmd-btn:active:not(:disabled) {
    transform: scale(0.98);
  }
  .cmd-btn.fixed-w {
    min-width: 72px;
  }
  .cmd-btn.neutral {
    background: #fafafa;
    border: 1px solid #e5e5ea;
    color: #444;
  }
  .cmd-btn.neutral:hover:not(:disabled) {
    background: #f0f7ff;
    border-color: rgba(0, 122, 204, 0.3);
    color: #007acc;
  }
  .cmd-btn.accent {
    background: #f8fbff;
    border: 1px solid rgba(0, 122, 204, 0.28);
    color: #007acc;
  }
  .cmd-btn.accent:hover:not(:disabled) {
    background: #e1f5fe;
    border-color: rgba(0, 122, 204, 0.45);
  }
  .cmd-btn.danger {
    background: #ffffff;
    border: 1px solid #e5e5ea;
    color: #666;
  }
  .cmd-btn.danger:hover:not(:disabled) {
    background: #ffebee;
    border-color: #ffcdd2;
    color: #f44336;
  }
  button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  /* Icons & Empty state */
  .icon {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
  }
  .icon-sm {
    width: 9px;
    height: 9px;
    flex-shrink: 0;
  }
  .spin {
    animation: spin 1s linear infinite;
  }
  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
  .empty-state {
    background: #fafafa;
    border: 1px dashed #e5e5ea;
    border-radius: 8px;
    padding: 22px 16px;
    text-align: center;
  }
  .empty-state p {
    margin: 0 0 4px 0;
    font-size: 0.85rem;
    font-weight: 500;
    color: #666;
  }
  .empty-state span {
    font-size: 0.78rem;
    color: #aeaeab;
  }
</style>
