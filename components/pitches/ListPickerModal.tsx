import { FlatList, Modal, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';

export type PickerItem = { id: number; label: string };

type Props = {
  visible: boolean;
  items: PickerItem[];
  /** Listenin en üstünde ayrı gösterilen öğe (konumdan bulunan il). */
  pinned?: PickerItem | null;
  /** Liste boşken gösterilen metin. */
  emptyText?: string;
  /**
   * Genişlik en uzun ada göre hesaplanıyor (karakter başına ~8px); bu değer
   * yanlara/ikona ayrılan payı ekliyor. Maç Oluştur'daki il modalı 48, ilçe
   * modalı 56 kullanıyor.
   */
  widthPadding?: number;
  onSelect: (item: PickerItem) => void;
  onClose: () => void;
};

/**
 * Maç Oluştur'daki il/ilçe seçicisiyle aynı görünüm ve davranış: ortada açılan
 * kart, genişliği en uzun ada göre, konumdan bulunan öğe en üstte ve ayrı.
 *
 * Stiller satır içi: className ile dinamik style karışımı NativeWind'de geriden
 * uygulanıyor (bu projede birçok kez kayma/eski renk sorununa yol açtı).
 */
export default function ListPickerModal({
  visible,
  items,
  pinned = null,
  emptyText,
  widthPadding = 56,
  onSelect,
  onClose,
}: Props) {
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  if (!visible) return null;

  const longest = [...items, ...(pinned ? [pinned] : [])].reduce(
    (m, i) => Math.max(m, i.label.length),
    0
  );
  const minWidth = items.length === 0 && !pinned ? 220 : 140;
  const modalWidth = Math.min(screenWidth * 0.85, Math.max(minWidth, longest * 8 + widthPadding));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: colors.overlay,
        }}
      >
        <View
          style={{
            backgroundColor: colors.surface,
            width: modalWidth,
            maxHeight: screenHeight * 0.75,
            alignSelf: 'center',
            borderRadius: 8,
            padding: 16,
          }}
        >
          <FlatList
            data={items}
            keyExtractor={(item) => item.id.toString()}
            ListHeaderComponent={
              pinned ? (
                <View style={{ borderBottomWidth: 2, borderBottomColor: colors.primary }}>
                  <TouchableOpacity
                    style={{ padding: 12, flexDirection: 'row', alignItems: 'center' }}
                    onPress={() => onSelect(pinned)}
                  >
                    <Ionicons name="locate" size={16} color={colors.primary} />
                    <Text style={{ marginLeft: 8, fontWeight: '600', color: colors.text }}>
                      {pinned.label}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null
            }
            ListEmptyComponent={
              emptyText ? (
                <Text style={{ color: colors.textSecondary, textAlign: 'center', paddingVertical: 16 }}>
                  {emptyText}
                </Text>
              ) : null
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}
                onPress={() => onSelect(item)}
              >
                <Text style={{ color: colors.text }}>{item.label}</Text>
              </TouchableOpacity>
            )}
          />
          <TouchableOpacity
            style={{ marginTop: 16, backgroundColor: '#16a34a', borderRadius: 4, padding: 12 }}
            onPress={onClose}
          >
            <Text style={{ color: 'white', textAlign: 'center' }}>{t('general.close')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
