import { useTranslation } from 'react-i18next';
import { Button, ScrollView, Switch, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themes/themed-text';
import type { PermissionStatus } from '@/hooks/settings/use-permission-statuses';
import type { Settings } from '@/hooks/settings/use-settings';
import { useTheme } from '@/hooks/use-theme';
import type { ExportFormat } from '@/services/export-share';

type SettingsViewProps = {
  cameraStatus: PermissionStatus;
  locationStatus: PermissionStatus;
  settings: Settings;
  onOpenSystemSettings: () => void;
  onExport: (format: ExportFormat) => void;
  onSyncNow: () => void;
  onRestore: () => void;
  isSyncing: boolean;
  syncMessage: string | null;
  onSignPast: () => void;
  onDeleteAll: () => void;
};

type PermissionLineProps = { label: string; status: PermissionStatus };

function PermissionLine({ label, status }: PermissionLineProps) {
  const { t } = useTranslation();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <ThemedText>{label}</ThemedText>
      <ThemedText>{t(`settings.status.${status}`)}</ThemedText>
    </View>
  );
}

type SwitchRowProps = {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
};

function SwitchRow({ label, value, onValueChange }: SwitchRowProps) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
      <ThemedText style={{ flex: 1 }}>{label}</ThemedText>
      <Switch value={value} onValueChange={onValueChange} />
    </View>
  );
}

export function SettingsView({
  cameraStatus,
  locationStatus,
  settings,
  onOpenSystemSettings,
  onExport,
  onSyncNow,
  onRestore,
  isSyncing,
  syncMessage,
  onSignPast,
  onDeleteAll,
}: SettingsViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 24 }}>
      <View style={{ gap: 8 }}>
        <ThemedText type="subtitle">{t('settings.permissions')}</ThemedText>
        <PermissionLine label={t('settings.camera')} status={cameraStatus} />
        <PermissionLine label={t('settings.location')} status={locationStatus} />
        <Button title={t('settings.openSystemSettings')} onPress={onOpenSystemSettings} />
      </View>

      <View style={{ gap: 8 }}>
        <ThemedText type="subtitle">{t('settings.identity')}</ThemedText>
        <SwitchRow
          label={t('settings.showName')}
          value={settings.showName}
          onValueChange={settings.setShowName}
        />
        {settings.showName && (
          <>
            <TextInput
              value={settings.displayName}
              onChangeText={settings.setDisplayName}
              placeholder={t('settings.displayNamePlaceholder')}
              placeholderTextColor={theme.textSecondary}
              style={{
                color: theme.text,
                backgroundColor: theme.backgroundElement,
                borderRadius: 8,
                padding: 12,
              }}
            />
            <Button title={t('settings.signPast')} onPress={onSignPast} />
          </>
        )}
        <ThemedText type="small">{t('settings.identityHint')}</ThemedText>
      </View>

      <View style={{ gap: 8 }}>
        <ThemedText type="subtitle">{t('settings.features')}</ThemedText>
        <SwitchRow
          label={t('settings.allowAi')}
          value={settings.allowAi}
          onValueChange={settings.setAllowAi}
        />
        <SwitchRow
          label={t('settings.allowExport')}
          value={settings.allowExport}
          onValueChange={settings.setAllowExport}
        />
        {(settings.allowExport || settings.allowAi) && (
          <TextInput
            value={settings.serverUrl}
            onChangeText={settings.setServerUrl}
            placeholder={t('settings.serverUrlPlaceholder')}
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={{
              color: theme.text,
              backgroundColor: theme.backgroundElement,
              borderRadius: 8,
              padding: 12,
            }}
          />
        )}
        {settings.allowExport && (
          <>
            <Button title={t('settings.syncNow')} onPress={onSyncNow} disabled={isSyncing} />
            <Button title={t('settings.restore')} onPress={onRestore} disabled={isSyncing} />
            {syncMessage !== null && <ThemedText type="small">{syncMessage}</ThemedText>}
          </>
        )}
        <ThemedText type="small">{t('settings.featuresHint')}</ThemedText>
      </View>

      <View style={{ gap: 8 }}>
        <ThemedText type="subtitle">{t('settings.data')}</ThemedText>
        <Button title={t('settings.exportCsv')} onPress={() => onExport('csv')} />
        <Button title={t('settings.exportGeojson')} onPress={() => onExport('geojson')} />
        <Button title={t('settings.deleteAll')} onPress={onDeleteAll} color="#d32f2f" />
      </View>
    </ScrollView>
  );
}
