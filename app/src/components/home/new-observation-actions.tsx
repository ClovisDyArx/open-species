import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themes/themed-text';
import { useTheme } from '@/hooks/use-theme';

type NewObservationActionsProps = {
  onTakePicture: () => void;
  onManualEntry: () => void;
};

type TileProps = {
  glyph: string;
  label: string;
  hint: string;
  onPress: () => void;
};

function Tile({ glyph, label, hint, onPress }: TileProps) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={hint}
      style={{
        flex: 1,
        aspectRatio: 1,
        borderRadius: 16,
        backgroundColor: theme.backgroundElement,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
      }}>
      <ThemedText style={{ fontSize: 44, lineHeight: 52 }}>{glyph}</ThemedText>
      <ThemedText type="smallBold">{label}</ThemedText>
    </Pressable>
  );
}

export function NewObservationActions({
  onTakePicture,
  onManualEntry,
}: NewObservationActionsProps) {
  const { t } = useTranslation();

  return (
    <View style={{ gap: 8, paddingHorizontal: 16 }}>
      <ThemedText type="subtitle">{t('home.newTitle')}</ThemedText>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Tile
          glyph="📷"
          label={t('home.takePicture')}
          hint={t('home.takePictureHint')}
          onPress={onTakePicture}
        />
        <Tile
          glyph="📝"
          label={t('home.manualEntry')}
          hint={t('home.manualEntryHint')}
          onPress={onManualEntry}
        />
      </View>
    </View>
  );
}
