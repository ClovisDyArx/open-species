import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SettingsView } from '@/components/settings/settings-view';
import { ThemedView } from '@/components/themes/themed-view';
import { usePermissionStatuses } from '@/hooks/settings/use-permission-statuses';
import { useSettings } from '@/hooks/settings/use-settings';
import { deleteAllObservations, signPastObservations } from '@/repositories/observation-repository';
import { exportAndShare, type ExportFormat } from '@/services/export-share';
import { deletePhoto } from '@/services/photo-storage';
import { requestSync, restoreFromServer, syncNow } from '@/services/sync-runner';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const permissions = usePermissionStatuses();
  const settings = useSettings();

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  async function handleSync() {
    setIsSyncing(true);
    try {
      const outcome = await syncNow();
      if (outcome === 'disabled') setSyncMessage(t('settings.syncDisabled'));
      else if (outcome === 'no-server') setSyncMessage(t('settings.syncNoServer'));
      else setSyncMessage(t('settings.syncDone', outcome));
    } catch (error) {
      console.warn('[sync] failed', error);
      setSyncMessage(t('settings.syncFailed'));
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleRestore() {
    setIsSyncing(true);
    try {
      const outcome = await restoreFromServer();
      if (outcome === 'disabled') setSyncMessage(t('settings.syncDisabled'));
      else if (outcome === 'no-server') setSyncMessage(t('settings.syncNoServer'));
      else setSyncMessage(t('settings.restoreDone', outcome));
    } catch (error) {
      console.warn('[restore] failed', error);
      setSyncMessage(t('settings.restoreFailed'));
    } finally {
      setIsSyncing(false);
    }
  }

  async function handleExport(format: ExportFormat) {
    try {
      await exportAndShare(format);
    } catch (error) {
      console.warn('[export] failed', error);
      Alert.alert(t('settings.exportError'));
    }
  }

  function handleSignPast() {
    const name = settings.displayName.trim();
    if (name === '') {
      Alert.alert(t('settings.signPastNeedsName'));
      return;
    }
    Alert.alert(t('settings.signPast'), t('settings.signPastConfirm', { name }), [
      { text: t('form.cancel'), style: 'cancel' },
      {
        text: t('settings.signPast'),
        onPress: () => signPastObservations(name),
      },
    ]);
  }

  function handleDeleteAll() {
    Alert.alert(t('settings.deleteAllTitle'), t('settings.deleteAllMessage'), [
      { text: t('form.cancel'), style: 'cancel' },
      {
        text: t('detail.delete'),
        style: 'destructive',
        onPress: () => {
          deleteAllObservations().forEach(deletePhoto);
          requestSync();
        },
      },
    ]);
  }

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <SettingsView
          cameraStatus={permissions.camera}
          locationStatus={permissions.location}
          settings={settings}
          onOpenSystemSettings={() => void Linking.openSettings()}
          onExport={(format) => void handleExport(format)}
          onSyncNow={() => void handleSync()}
          onRestore={() => void handleRestore()}
          isSyncing={isSyncing}
          syncMessage={syncMessage}
          onSignPast={handleSignPast}
          onDeleteAll={handleDeleteAll}
        />
      </SafeAreaView>
    </ThemedView>
  );
}
