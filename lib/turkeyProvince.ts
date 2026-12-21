import * as Location from 'expo-location';

/**
 * İl/ilçe adlarını karşılaştırmak için.
 *
 * Ters coğrafi kodlama cihaza ve dile göre aynı ili farklı yazabiliyor
 * ("Hakkari" / "Hakkâri", "Istanbul" / "İstanbul", "İzmir Province"). Veritabanı
 * adlarıyla birebir eşleşmeyi beklemek yerine iki tarafı da aynı sade biçime
 * indiriyoruz: Türkçe harfler ve düzeltme işaretleri ASCII'ye çevrilir, boşluk
 * ve noktalama atılır. Intl'e güvenmiyoruz (bkz. turkeyDate.ts): bazı cihazlarda
 * 'tr-TR' yerel ayarı yok ve toLocaleLowerCase sessizce İngilizceye düşüyor.
 */
const FOLD: Record<string, string> = {
  İ: 'i', I: 'i', ı: 'i', Î: 'i', î: 'i',
  Ç: 'c', ç: 'c',
  Ğ: 'g', ğ: 'g',
  Ö: 'o', ö: 'o',
  Ş: 's', ş: 's',
  Ü: 'u', ü: 'u', Û: 'u', û: 'u',
  Â: 'a', â: 'a',
};

export function foldTr(value: string): string {
  return value
    .replace(/[İIıÎîÇçĞğÖöŞşÜüÛûÂâ]/g, (c) => FOLD[c] ?? c)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/** Aday adlardan ilk eşleşen öğeyi (il ya da ilçe) döndürür. */
export function findByName<T extends { name: string }>(
  items: T[],
  candidates: (string | null | undefined)[]
): T | null {
  for (const candidate of candidates) {
    if (!candidate) continue;
    // "İzmir Province" / "İzmir İli" gibi ek almış adlar. Ek yalnızca
    // geocoder çıktısında olabiliyor; veritabanı adlarına dokunmuyoruz
    // ("Dikili" gibi gerçek adlar "ili" ile bitiyor).
    const key = foldTr(candidate.replace(/\s+(province|[iİ]li|[iİ]l)$/i, ''));
    if (!key) continue;
    const hit = items.find((item) => foldTr(item.name) === key);
    if (hit) return hit;
  }
  return null;
}

/**
 * Cihazın konumundan ili bulur. İzin yoksa, konum alınamazsa ya da il listede
 * yoksa null döner; çağıran taraf hiçbir şey seçmeden devam eder.
 *
 * Önce son bilinen konum denenir: anlık konum bazı cihazlarda çok geç geliyor
 * ve burada beklemek formu açan kişiyi bekletirdi.
 */
export async function detectProvinceFromLocation<T extends { id: number; name: string }>(
  provinces: T[]
): Promise<T | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const pos =
      (await Location.getLastKnownPositionAsync()) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    if (!pos) return null;
    const [place] = await Location.reverseGeocodeAsync(pos.coords);
    // Türkiye'de il çoğunlukla region, bazı cihazlarda city/subregion olarak gelir.
    return findByName(provinces, [place?.region, place?.city, place?.subregion]);
  } catch (e) {
    console.warn('[Saha] konumdan il bulunamadı:', e);
    return null;
  }
}
