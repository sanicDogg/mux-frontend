<script lang="ts">
  import type { DeviceFile } from "../lib/api";
  import { createApiBaseUrl } from "../lib/baseService";

  interface Props {
    files?: DeviceFile[];
    isUploading?: boolean;
    uploadProgress?: number;
    uploadedBytes?: number;
    totalBytes?: number;
    uploadSpeed?: number;
    uploadingFileNames?: string[];
    uploadError?: string | null;
    onFilesDropped?: (files: File[]) => void;
    onCancelUpload?: () => void;
    onDeleteFile?: (fileId: string) => void;
  }

  let {
    files = [],
    isUploading = false,
    uploadProgress = 0,
    uploadedBytes = 0,
    totalBytes = 0,
    uploadSpeed = 0,
    uploadingFileNames = [],
    uploadError = null,
    onFilesDropped,
    onCancelUpload,
    onDeleteFile,
  }: Props = $props();

  let isDragOver = $state<boolean>(false);
  let copiedFileId = $state<string | null>(null);

  let etaSeconds = $derived.by(() => {
    if (uploadSpeed <= 0 || totalBytes <= uploadedBytes) return null;
    const remainingBytes = totalBytes - uploadedBytes;
    return Math.ceil(remainingBytes / uploadSpeed);
  });

  let uploadTitle = $derived.by(() => {
    if (uploadingFileNames.length === 0) return "";
    if (uploadingFileNames.length === 1) return uploadingFileNames[0];
    return `${uploadingFileNames[0]} (+${uploadingFileNames.length - 1} more)`;
  });

  const apiBase = createApiBaseUrl();

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    if (isUploading) return;
    isDragOver = true;
  }

  function handleDragLeave() {
    isDragOver = false;
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    isDragOver = false;
    if (isUploading) return;

    if (e.dataTransfer && e.dataTransfer.files) {
      const droppedFiles = Array.from(e.dataTransfer.files);
      if (droppedFiles.length > 0 && onFilesDropped) {
        onFilesDropped(droppedFiles);
      }
    }
  }

  function handleInputChange(e: Event & { currentTarget: HTMLInputElement }) {
    if (isUploading) return;

    if (e.currentTarget.files) {
      const selectedFiles = Array.from(e.currentTarget.files);
      if (selectedFiles.length > 0 && onFilesDropped) {
        onFilesDropped(selectedFiles);
      }
    }
  }

  function copyDownloadLink(fileId: string) {
    if (!fileId) return;

    const fullUrl = new URL(
      `${apiBase}/files/download/${fileId}`,
      window.location.origin,
    ).href;

    navigator.clipboard
      .writeText(fullUrl)
      .then(() => {
        copiedFileId = fileId;
        setTimeout(() => {
          if (copiedFileId === fileId) copiedFileId = null;
        }, 1500);
      })
      .catch((err) => {
        console.error("Failed to copy link:", err);
      });
  }

  function downloadFile(fileId: string) {
    window.open(`${apiBase}/files/download/${fileId}`, "_blank");
  }

  function openRawFile(fileId: string) {
    window.open(
      `${apiBase}/files/download/${fileId}?inline=true`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  function formatBytes(bytes: number, decimals = 2): string {
    if (!bytes || bytes <= 0) return "0.00 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    const value = bytes / Math.pow(k, i);
    return (i === 0 ? Math.round(value) : value.toFixed(dm)) + " " + sizes[i];
  }

  function formatDuration(seconds: number | null): string {
    if (seconds === null || !isFinite(seconds)) return "";
    if (seconds < 60) return `${seconds}s left`;

    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins < 60) return `${mins}m ${secs}s left`;

    const hours = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hours}h ${remMins}m left`;
  }
</script>

<div
  class="file-manager-container"
  class:dragover={isDragOver}
  class:uploading={isUploading}
  ondragover={handleDragOver}
  ondragleave={handleDragLeave}
  ondrop={handleDrop}
  role="region"
  aria-label="File manager with Drag and Drop"
>
  <!-- Drag and Drop Zone -->
  <div class="drop-zone">
    <div class="drop-zone-content">
      {#if isUploading}
        <div class="progress-container">
          <p class="drop-text">
            {#if uploadProgress < 100}
              Uploading to device... <strong>{uploadProgress}%</strong>
            {:else}
              Saving on device...
            {/if}
          </p>

          {#if uploadTitle}
            <p class="uploading-filename" title={uploadingFileNames.join(", ")}>
              {uploadTitle}
            </p>
          {/if}

          <div class="progress-bar-track">
            <div
              class="progress-bar-fill"
              style="width: {uploadProgress}%"
            ></div>
          </div>

          {#if totalBytes > 0 && uploadProgress < 100}
            <div class="upload-stats">
              <span>
                {formatBytes(uploadedBytes)} / {formatBytes(totalBytes)}
              </span>
              <span>
                {#if uploadSpeed > 0}
                  {formatBytes(uploadSpeed)}/s{#if etaSeconds !== null}
                    • {formatDuration(etaSeconds)}{/if}
                {:else}
                  Calculating...
                {/if}
              </span>
            </div>
          {/if}

          {#if onCancelUpload && uploadProgress < 100}
            <button
              type="button"
              class="cancel-upload-btn"
              onclick={onCancelUpload}
            >
              Cancel
            </button>
          {/if}
        </div>
      {:else}
        <svg
          xmlns="http://w3.org"
          width="48"
          height="48"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="drop-icon"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline
            points="17 8 12 3 7 8"
          /><line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        <p class="drop-text">
          Drop files here or
          <label class="file-label">
            choose manually
            <input
              type="file"
              multiple
              onchange={handleInputChange}
              disabled={isUploading}
              class="file-input"
            />
          </label>
        </p>
      {/if}
    </div>
  </div>

  {#if uploadError}
    <div class="error-message" role="alert">
      <svg
        class="error-icon"
        xmlns="http://w3.org"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <p class="error-text">{uploadError}</p>
    </div>
  {/if}

  <!-- Shared file list -->
  <div class="file-list-section">
    <h3>Shared files ({files.length})</h3>

    {#if files.length === 0}
      <div class="empty-state">
        <p>No available files or the list is loading...</p>
      </div>
    {:else}
      <div class="files-grid">
        {#each files as file (file.id || file.name)}
          <div class="file-card">
            <div class="file-icon">
              <!-- SVG File Icon -->
              <svg
                xmlns="http://w3.org"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path
                  d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"
                /><polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
            <div class="file-info">
              <span class="file-name" title={file.name}>{file.name}</span>
              <span class="file-size">{formatBytes(file.size)}</span>
            </div>

            <div class="file-actions">
              <button
                class="action-btn copy-link-btn"
                class:copied={copiedFileId === file.id}
                aria-label={copiedFileId === file.id
                  ? "Link copied"
                  : "Copy download link"}
                title={copiedFileId === file.id
                  ? "Copied!"
                  : "Copy download link"}
                onclick={() => copyDownloadLink(file.id)}
              >
                {#if copiedFileId === file.id}
                  <svg
                    xmlns="http://w3.org"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                {:else}
                  <svg
                    xmlns="http://w3.org"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path
                      d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"
                    />
                    <path
                      d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"
                    />
                  </svg>
                {/if}
              </button>

              <button
                class="action-btn raw-btn"
                aria-label="Open Raw"
                title="Open Raw"
                onclick={() => openRawFile(file.id)}
              >
                <svg
                  xmlns="http://w3.org"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>

              <button
                class="action-btn download-btn"
                aria-label="Download"
                title="Download"
                onclick={() => downloadFile(file.id)}
              >
                <svg
                  xmlns="http://w3.org"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path
                    d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"
                  /><polyline points="7 10 12 15 17 10" /><line
                    x1="12"
                    y1="15"
                    x2="12"
                    y2="3"
                  />
                </svg>
              </button>

              {#if onDeleteFile}
                <button
                  class="action-btn delete-btn"
                  aria-label="Delete"
                  title="Delete"
                  onclick={() => onDeleteFile(file.id)}
                >
                  <svg
                    xmlns="http://w3.org"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <polyline points="3 6 5 6 21 6" /><path
                      d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"
                    /><line x1="10" y1="11" x2="10" y2="17" /><line
                      x1="14"
                      y1="11"
                      x2="14"
                      y2="17"
                    />
                  </svg>
                </button>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .spinner {
    animation: spin 1s linear infinite;
  }
  @keyframes spin {
    100% {
      transform: rotate(360deg);
    }
  }
  .uploading .drop-zone {
    border-color: #3b82f6;
    background-color: #f0f7ff;
  }

  .uploading-filename {
    margin: -4px 0 2px 0;
    font-size: 13px;
    font-weight: 500;
    color: #2d3748;
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .error-message {
    display: flex;
    align-items: center;
    gap: 10px;
    color: #b91c1c;
    background-color: #fef2f2;
    border: 1px solid #fecaca;
    border-left: 4px solid #ef4444;
    padding: 12px 16px;
    margin-top: 16px;
    font-size: 14px;
    line-height: 1.4;
    animation: slideDown 0.2s ease-out;
  }

  .error-icon {
    flex-shrink: 0;
    color: #ef4444;
  }

  .error-text {
    margin: 0;
    font-weight: 500;
  }

  @keyframes slideDown {
    from {
      opacity: 0;
      transform: translateY(-6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .file-manager-container {
    width: 100%;
    max-width: 800px;
    background: #ffffff;
    border-radius: 16px;
    padding: 24px;
    box-sizing: border-box;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
    margin-top: 20px;
    transition:
      transform 0.2s ease,
      border-color 0.2s ease;
    border: 2px solid transparent;
  }

  .file-manager-container.dragover {
    border-color: #4a90e2;
    transform: scale(1.01);
  }

  .drop-zone {
    border: 2px dashed #e0e6ed;
    border-radius: 12px;
    padding: 32px 20px;
    text-align: center;
    background: #f8fafc;
    transition:
      background-color 0.2s ease,
      border-color 0.2s ease;
  }

  .dragover .drop-zone {
    background: #edf5ff;
    border-color: #4a90e2;
  }

  .drop-zone-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  .drop-icon {
    color: #a0aec0;
    transition: color 0.2s ease;
  }

  .dragover .drop-icon {
    color: #4a90e2;
  }

  .drop-text {
    font-size: 15px;
    color: #4a5568;
    margin: 0;
  }

  .upload-stats {
    width: 100%;
    min-height: 18px;
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: #64748b;
    font-variant-numeric: tabular-nums;
  }

  .upload-stats span {
    white-space: nowrap;
  }

  .progress-container {
    width: 100%;
    max-width: 340px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }

  .progress-bar-track {
    width: 100%;
    height: 8px;
    background-color: #e2e8f0;
    border-radius: 999px;
    overflow: hidden;
  }

  .progress-bar-fill {
    height: 100%;
    background-color: #4a90e2;
    transition: width 0.15s ease-out;
  }

  .cancel-upload-btn {
    margin-top: 4px;
    background: none;
    border: 1px solid #cbd5e1;
    color: #64748b;
    font-size: 12px;
    padding: 4px 12px;
    border-radius: 6px;
    cursor: pointer;
    transition: all 0.2s;
  }

  .cancel-upload-btn:hover {
    background-color: #fee2e2;
    border-color: #fca5a5;
    color: #ef4444;
  }

  .file-label {
    color: #4a90e2;
    text-decoration: underline;
    cursor: pointer;
    font-weight: 500;
  }

  .file-input {
    display: none;
  }

  .file-list-section {
    margin-top: 28px;
  }

  .file-list-section h3 {
    margin: 0 0 16px 0;
    font-size: 18px;
    color: #2d3748;
  }

  .empty-state {
    text-align: center;
    color: #718096;
    padding: 40px 0;
    font-size: 14px;
  }

  .files-grid {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .file-card {
    display: flex;
    align-items: center;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 12px 16px;
    gap: 14px;
  }

  .file-icon {
    color: #4a90e2;
    display: flex;
    align-items: center;
  }

  .file-info {
    display: flex;
    flex-direction: column;
    flex-grow: 1;
    min-width: 0;
  }

  .file-name {
    font-size: 14px;
    font-weight: 500;
    color: #2d3748;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .file-size {
    font-size: 12px;
    color: #718096;
    margin-top: 2px;
  }

  .file-actions {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .action-btn {
    background: none;
    border: none;
    color: #718096;
    cursor: pointer;
    padding: 6px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition:
      background-color 0.2s,
      color 0.2s;
  }

  .raw-btn:hover {
    background-color: #e2e8f0;
    color: #4a90e2;
  }

  .download-btn:hover {
    background-color: #e2e8f0;
    color: #2d3748;
  }

  .delete-btn:hover {
    background-color: #fee2e2;
    color: #ef4444;
  }

  .copy-link-btn:hover {
    background-color: #e2e8f0;
    color: #4a90e2;
  }

  .copy-link-btn.copied {
    background-color: #dcfce7;
    color: #16a34a;
  }
</style>
