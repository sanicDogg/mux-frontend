// src/lib/fileStorage.svelte.ts

import { SvelteMap } from 'svelte/reactivity';
import { BaseSseService } from './baseService';
import { syncMapFromApi } from './api';
import type {
  DeviceFile,
  FileAddedEvent,
  FileDeletedEvent,
  FileListUpdatedEvent,
  SseMessage,
} from './api';

const API_PATHS = {
  upload: (apiBase: string) => `${apiBase}/shared/upload`,
  list: (apiBase: string) => `${apiBase}/shared/list`,
  delete: (apiBase: string, fileId: string) => `${apiBase}/shared/${fileId}`,
} as const;

export class FileStorageService extends BaseSseService {
  filesMap = new SvelteMap<string, DeviceFile>();

  isUploading = $state<boolean>(false);
  uploadProgress = $state<number>(0);
  uploadedBytes = $state<number>(0);
  totalBytes = $state<number>(0)
  uploadSpeed = $state<number>(0);
  uploadingFileNames = $state<string[]>([]);
  uploadError = $state<string | null>(null);

  #activeXhr: XMLHttpRequest | null = null;

  get filesList() {
    return Array.from(this.filesMap.values());
  }

  constructor() {
    super();
  }

  async init(): Promise<void> {
    const filesUrl = API_PATHS.list(this.apiBase);

    await syncMapFromApi<DeviceFile, { files: DeviceFile[] }, 'id'>(
      filesUrl,
      this.filesMap,
      (data) => data.files || [],
      'Device Files',
      'id',
    );
  }

  handleSseMessage(msg: SseMessage): void {
    switch (msg.type) {
      case 'FILE_LIST_UPDATED': {
        const event = msg as FileListUpdatedEvent;
        this.filesMap.clear();
        event.files.forEach((file) => this.filesMap.set(file.id, file));
        break;
      }
      case 'FILE_ADDED': {
        const event = msg as FileAddedEvent;
        this.filesMap.set(event.file.id, event.file);
        break;
      }
      case 'FILE_DELETED': {
        const event = msg as FileDeletedEvent;
        this.filesMap.delete(event.fileId);
        break;
      }
    }
  }

  #sendWithProgress(url: string, formData: FormData): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      this.#activeXhr = xhr;

      let lastTime = Date.now();
      let lastLoaded = 0;

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          this.uploadedBytes = event.loaded;
          this.totalBytes = event.total;
          this.uploadProgress = Math.round((event.loaded / event.total) * 100);

          const now = Date.now();
          const timeDiff = (now - lastTime) / 1000;
          if (timeDiff >= 0.5) {
            const bytesDiff = event.loaded - lastLoaded;
            this.uploadSpeed = bytesDiff / timeDiff;
            lastTime = now;
            lastLoaded = event.loaded;
          }
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText));
          } catch {
            resolve(xhr.responseText);
          }
        } else {
          reject(new Error(`Server error: ${xhr.status} ${xhr.statusText}`));
        }
      };

      xhr.onerror = () => reject(new Error('Network error during upload'));
      xhr.onabort = () => reject(new Error('Upload cancelled'));

      xhr.open('POST', url);
      xhr.send(formData);
    });
  }

  #resetUploadState(): void {
    this.isUploading = false;
    this.uploadProgress = 0;
    this.uploadedBytes = 0;
    this.totalBytes = 0;
    this.uploadSpeed = 0;
    this.uploadingFileNames = [];
    this.#activeXhr = null;
  }

  async uploadFiles(files: FileList | File[]): Promise<void> {
        if (!files || files.length === 0) return;

    this.#resetUploadState();
    this.isUploading = true;
    this.uploadError = null;

    let initialTotal = 0;
    const names: string[] = [];
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
      initialTotal += files[i].size;
      names.push(files[i].name);
    }
    this.totalBytes = initialTotal;
    this.uploadingFileNames = names;

    try {
      const uploadUrl = API_PATHS.upload(this.apiBase);
      const result = await this.#sendWithProgress(uploadUrl, formData);
      console.log('Successfully sent files:', result);
    } catch (error: unknown) {
      if (error instanceof Error && error.message === 'Upload cancelled') {
        console.log('Upload aborted by user');
      } else {
        console.error('Error uploading files:', error);
        this.uploadError =
          error instanceof Error ? error.message : String(error);
      }
    } finally {
      this.#resetUploadState();
    }
  }

  cancelUpload(): void {
    if (this.#activeXhr) {
      this.#activeXhr.abort();
      this.#activeXhr = null;
    }
  }

  async deleteFile(fileId: string): Promise<void> {
    if (!fileId) return;

    try {
      const deleteUrl = API_PATHS.delete(this.apiBase, fileId);

      const response = await fetch(deleteUrl, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.statusText}`);
      }

      this.filesMap.delete(fileId);
    } catch (error: unknown) {
      console.error('Error deleting file:', error);
      this.uploadError = `Failed to delete file: ${String(error)}`;
    }
  }

  override destroy(): void {
    this.cancelUpload();
    super.destroy();
    this.filesMap.clear();
    this.uploadError = null;
    this.#resetUploadState();
  }
}
