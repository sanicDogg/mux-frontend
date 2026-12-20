<script lang="ts">
  import ControlPanel from "./components/ControlPanel.svelte";
  import TabMenu from "./components/TabMenu.svelte";
  import NotificationsView from "./pages/NotificationsView.svelte";
  import ClipboardView from "./pages/ClipboardView.svelte";
  import FileManagerView from "./pages/FileManagerView.svelte";
  import RemoteControlView from "./pages/RemoteControlView.svelte";

  import { SseManager } from "./lib/sseManager.svelte";

  import { NotificationService } from "./lib/notifications.svelte";
  import { DeviceStateService } from "./lib/deviceState.svelte";
  import { FileStorageService } from "./lib/fileStorage.svelte";
  import { SharedTextService } from "./lib/sharedText.svelte";
  import { AppStateService } from "./lib/appState.svelte";
  import { FcmService } from "./lib/fcm.svelte";

  const notificationService = new NotificationService();
  const deviceService = new DeviceStateService();
  const fileStorage = new FileStorageService();
  const sharedTextService = new SharedTextService();
  const fcmService = new FcmService();

  const appState = new AppStateService();

  const sseManager = new SseManager(
    [
      notificationService,
      deviceService,
      fileStorage,
      sharedTextService,
      fcmService,
    ],
    appState,
  );

  const deviceState = $derived(deviceService.currentDevice);

  $effect(() => {
    Promise.all([
      notificationService.init(),
      deviceService.init(),
      fileStorage.init(),
      sharedTextService.init(),
      fcmService.init(),
    ]).then(() => {
      sseManager.init();
    });

    return () => {
      sseManager.destroy();
      notificationService.destroy();
      deviceService.destroy();
      fileStorage.destroy();
      sharedTextService.destroy();
      fcmService.destroy();
    };
  });

  $effect(() => {
    if (!appState.sseEnabled) {
      notificationService.clearClients();
    }
  });

  function handleFilesDropped(files: File[]) {
    fileStorage.uploadFiles(files);
  }
</script>

<main>
  <ControlPanel
    bind:isSseEnabled={appState.sseEnabled}
    userCount={notificationService.userCount}
    clients={Array.from(notificationService.clientsMap.values())}
    notificationCount={notificationService.count}
    batteryLevel={deviceState?.batteryLevel}
    isWifiConnected={deviceState?.isWifiConnected}
    wifiName={deviceState?.wifiName}
    isCellularConnected={deviceState?.isCellularConnected ?? false}
    cellularTech={deviceState?.cellularTechnology}
    signalStrength={deviceState?.signalStrength}
    cellularOperator={deviceState?.cellularOperator}
    isBluetoothOn={deviceState?.isBluetoothOn}
    bluetoothName={deviceState?.bluetoothName}
    isVpnActive={deviceState?.isVpnActive}
    isMediaPlaying={deviceState?.isMediaPlaying}
    isAirplaneMode={deviceState?.isAirplaneModeOn}
    isCharging={deviceState?.isCharging}
  />

  <TabMenu bind:value={appState.currentPage} />

  {#if appState.currentPage === "notifications"}
    <NotificationsView {notificationService} />
  {:else if appState.currentPage === "clipboard"}
    <ClipboardView
      text={deviceState?.clipboardText}
      capturedAt={deviceState?.clipboardCapturedAt}
      history={deviceService.clipboardHistory}
      onDeleteItem={(id) => deviceService.deleteClipboardItem(id)}
      onClearAll={() => deviceService.clearAllClipboard()}
      {sharedTextService}
    />
  {:else if appState.currentPage === "files"}
    <FileManagerView
      files={fileStorage.filesList}
      isUploading={fileStorage.isUploading}
      uploadProgress={fileStorage.uploadProgress}
      uploadedBytes={fileStorage.uploadedBytes}
      totalBytes={fileStorage.totalBytes}
      uploadSpeed={fileStorage.uploadSpeed}
      uploadingFileNames={fileStorage.uploadingFileNames}
      uploadError={fileStorage.uploadError}
      onFilesDropped={handleFilesDropped}
      onCancelUpload={() => fileStorage.cancelUpload()}
      onDeleteFile={(id) => fileStorage.deleteFile(id)}
    />
  {:else if appState.currentPage === "remote"}
    <RemoteControlView {fcmService} />
  {/if}
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    min-height: 100vh;
    width: 100%;
    padding: 20px;
    box-sizing: border-box;
    background-color: #f5f7fb;
  }
</style>
