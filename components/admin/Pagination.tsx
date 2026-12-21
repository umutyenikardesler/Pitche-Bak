import { Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '@/contexts/LanguageContext';

type Props = {
  /** 0'dan başlar. */
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
};

/** Admin tablolarının altındaki "‹ 1 / 5 ›" gezinmesi. Tek sayfaysa görünmez. */
export default function Pagination({ page, totalPages, onChange }: Props) {
  const { t } = useLanguage();
  if (totalPages <= 1) return null;

  const atStart = page === 0;
  const atEnd = page >= totalPages - 1;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10 }}>
      <TouchableOpacity
        onPress={() => onChange(Math.max(0, page - 1))}
        disabled={atStart}
        style={{
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 8,
          backgroundColor: atStart ? '#e5e7eb' : '#065f46',
        }}
      >
        <Ionicons name="chevron-back" size={16} color={atStart ? '#9ca3af' : 'white'} />
      </TouchableOpacity>
      <Text style={{ marginHorizontal: 14, fontSize: 13, fontWeight: '600', color: '#374151' }}>
        {t('admin.reports.pageOf')
          .replace('{current}', String(page + 1))
          .replace('{total}', String(totalPages))}
      </Text>
      <TouchableOpacity
        onPress={() => onChange(Math.min(totalPages - 1, page + 1))}
        disabled={atEnd}
        style={{
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 8,
          backgroundColor: atEnd ? '#e5e7eb' : '#065f46',
        }}
      >
        <Ionicons name="chevron-forward" size={16} color={atEnd ? '#9ca3af' : 'white'} />
      </TouchableOpacity>
    </View>
  );
}
