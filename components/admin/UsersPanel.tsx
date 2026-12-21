import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/services/supabase';
import Pagination from '@/components/admin/Pagination';

const PAGE_SIZE = 14;

type UserRow = {
  id: string;
  name: string | null;
  surname: string | null;
  email: string | null;
  created_at: string | null;
};

const colWidths = { no: 44, joined: 112 };

/** Ad Soyad ve E-posta sütunlarının genişlik sınırları (px); asıl genişlik sayfadaki en uzun metne göre. */
const NAME_MIN_WIDTH = 130;
const NAME_MAX_WIDTH = 280;
const EMAIL_MIN_WIDTH = 200;
const EMAIL_MAX_WIDTH = 340;
/** 12 punto yazıda karakter başına payı; geniş harfler (m, w) için biraz bol. */
const CHAR_WIDTH = 7;
/** Sütunun iki yanındaki boşluk payı. */
const COL_PADDING = 16;

/** Metin tek satıra sığsın: sütun, görünen sayfadaki en uzun metne göre açılır. */
function fitWidth(longest: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, longest * CHAR_WIDTH + COL_PADDING));
}

function displayName(u: { name: string | null; surname: string | null }): string {
  return [u.name, u.surname].filter(Boolean).join(' ') || '-';
}

/**
 * users.created_at Türkiye duvar saatiyle, saat dilimsiz saklanıyor
 * ("2026-12-09T21:54:34.7"). Intl/Date'e güvenmeden metinden biçimlendiriliyor:
 * cihazın saat dilimi tarihi kaydırmasın, yerel ayar biçimi değiştirmesin.
 */
function formatJoined(value: string | null): string {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  return m ? `${m[3]}.${m[2]}.${m[1]} ${m[4]}:${m[5]}` : '-';
}

type Props = {
  /** Üst ekranda aşağı çekip yenilenince artar; liste yeniden yüklenir. */
  refreshToken?: number;
};

/**
 * Kullanıcı listesi: en son kaydolan en üstte, 10'ar 10'ar. Sayfalama sunucuda
 * yapılıyor: kullanıcı sayısı büyüyebilir, hepsini indirip dilimlemek yerine
 * yalnızca görünen 10 satır çekiliyor.
 */
export default function UsersPanel({ refreshToken = 0 }: Props) {
  const { t } = useLanguage();
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // Sayfa hızlı değiştirilirse eski sorgunun yanıtı yenisinin üstüne yazmasın.
  const requestRef = useRef(0);

  useEffect(() => {
    const request = ++requestRef.current;
    setLoading(true);
    setFailed(false);

    (async () => {
      const from = page * PAGE_SIZE;
      // E-posta users tablosundan okunamıyor (herkese açık olmamalı); liste
      // yalnızca admin rolündeki oturuma satır veren admin_list_users ile
      // çekiliyor. Toplam sayı yalnızca id sütunuyla sayılabiliyor.
      const [pageRes, countRes] = await Promise.all([
        supabase.rpc('admin_list_users', { p_limit: PAGE_SIZE, p_offset: from }),
        supabase.from('users').select('id', { count: 'exact', head: true }),
      ]);
      const data = pageRes.data as UserRow[] | null;
      const count = countRes.count;
      const error = pageRes.error ?? countRes.error;

      if (request !== requestRef.current) return;

      if (error) {
        console.error('[Admin] kullanıcılar alınamadı:', error);
        setRows([]);
        setFailed(true);
      } else {
        const totalCount = count ?? 0;
        // Kullanıcı silinmişse bulunulan sayfa artık boş kalabilir.
        const lastPage = Math.max(0, Math.ceil(totalCount / PAGE_SIZE) - 1);
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setRows((data ?? []) as UserRow[]);
        setTotal(totalCount);
      }
      setLoading(false);
    })();
  }, [page, refreshToken]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const nameWidth = fitWidth(
    rows.reduce((m, u) => Math.max(m, displayName(u).length), 0),
    NAME_MIN_WIDTH,
    NAME_MAX_WIDTH
  );
  const emailWidth = fitWidth(
    rows.reduce((m, u) => Math.max(m, (u.email ?? '').length), 0),
    EMAIL_MIN_WIDTH,
    EMAIL_MAX_WIDTH
  );
  const headStyle = { color: 'white', fontWeight: '700', fontSize: 12 } as const;

  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={true}>
        <View>
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: '#065f46',
              paddingVertical: 10,
              paddingHorizontal: 8,
              borderTopLeftRadius: 8,
              borderTopRightRadius: 8,
            }}
          >
            <Text style={[headStyle, { width: colWidths.no }]}>{t('admin.users.colNo')}</Text>
            <Text style={[headStyle, { width: nameWidth }]}>{t('admin.users.colName')}</Text>
            <Text style={[headStyle, { width: emailWidth }]}>{t('admin.users.colEmail')}</Text>
            <Text style={[headStyle, { width: colWidths.joined, textAlign: 'right' }]}>
              {t('admin.users.colJoined')}
            </Text>
          </View>

          {loading ? (
            <View style={{ padding: 24, backgroundColor: '#f9fafb', borderWidth: 1, borderTopWidth: 0, borderColor: '#e5e7eb', borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }}>
              <ActivityIndicator color="#16a34a" />
            </View>
          ) : rows.length === 0 ? (
            <View style={{ padding: 24, backgroundColor: '#f9fafb', borderWidth: 1, borderTopWidth: 0, borderColor: '#e5e7eb', borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }}>
              <Text style={{ color: '#6b7280', textAlign: 'center' }}>
                {failed ? t('admin.users.loadFailed') : t('admin.users.empty')}
              </Text>
            </View>
          ) : (
            rows.map((u, i) => (
              <View
                key={u.id}
                style={{
                  flexDirection: 'row',
                  paddingVertical: 10,
                  paddingHorizontal: 8,
                  backgroundColor: i % 2 === 0 ? '#ffffff' : '#f9fafb',
                  borderLeftWidth: 1,
                  borderRightWidth: 1,
                  borderBottomWidth: 1,
                  borderColor: '#e5e7eb',
                  ...(i === rows.length - 1 ? { borderBottomLeftRadius: 8, borderBottomRightRadius: 8 } : {}),
                }}
              >
                {/* Sıra numarası kayıt sırası: en yeni kullanıcı en büyük numara,
                    liste sondan başa doğru azalıyor. */}
                <Text style={{ width: colWidths.no, fontSize: 12, color: '#374151' }}>
                  {total - (page * PAGE_SIZE + i)}
                </Text>
                <Text style={{ width: nameWidth, fontSize: 12, color: '#374151' }} numberOfLines={1}>
                  {displayName(u)}
                </Text>
                <Text style={{ width: emailWidth, fontSize: 12, color: '#374151' }} numberOfLines={1}>
                  {u.email || '-'}
                </Text>
                <Text style={{ width: colWidths.joined, fontSize: 11, color: '#6b7280', textAlign: 'right' }}>
                  {formatJoined(u.created_at)}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </View>
  );
}
