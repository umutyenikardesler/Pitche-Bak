-- E-posta gizliliği, 2. adım: users.email sütununu herkese kapat.
--
-- !!! BU DOSYA BİLEREK supabase/migrations DIŞINDA !!!
-- `supabase db push` migrations klasöründeki her şeyi uygular. Bu dosyayı oraya
-- koymak, yeni uygulama sürümü yaygınlaşmadan kilidi açıp YAYINDAKİ uygulamaları
-- bozardı. Elle, Supabase SQL Editor'den çalıştırın.
--
-- ÖN KOŞULLAR (hepsi tamam olmadan çalıştırmayın):
--   1. supabase/migrations/20261222000000_email_privacy_rpcs.sql uygulanmış olmalı
--      (email_exists ve admin_list_users fonksiyonları).
--   2. e-posta sütununa dokunmayan uygulama sürümü (2.1.5+) yayınlanmış ve
--      kullanıcıların büyük kısmı güncellemiş olmalı.
--
-- ESKİ SÜRÜMLERE ETKİSİ (bu yüzden beklemek gerekiyor): 2.1.4 ve öncesi
--   * profil ekranları (select("*")) "permission denied" verir,
--   * Ayarlar > hesap e-postası okunamaz,
--   * kayıt ve "şifremi unuttum" ön kontrolü hata verir.
-- Giriş yapmak ve diğer her şey çalışmaya devam eder.
--
-- NE YAPAR: Tablo düzeyindeki SELECT'i kaldırır, e-posta HARİÇ tüm sütunlar için
-- sütun düzeyinde geri verir. Satır güvenliği (RLS) politikalarına dokunmaz.
-- INSERT/UPDATE yetkileri aynen kalır (kayıt ve e-posta değişikliği yazabilir;
-- yalnızca okuyamaz). service_role (edge function'lar) ve veritabanı
-- tetikleyicileri (SECURITY DEFINER) etkilenmez.
--
-- DİKKAT: users tablosuna yeni sütun eklenirse otomatik okunabilir OLMAZ; aşağıdaki
-- GRANT listesine ve lib/userColumns.ts'ye eklenmesi gerekir.

BEGIN;

REVOKE SELECT ON public.users FROM anon, authenticated;

GRANT SELECT (
  id, name, surname, age, height, weight, description,
  created_at, profile_image, role
) ON public.users TO anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- DOĞRULAMA (giriş yapmadan, herkese açık anahtarla):
--   GET /rest/v1/users?select=id,name&limit=1   -> 200, satır döner
--   GET /rest/v1/users?select=email&limit=1     -> 401/403 "permission denied"
--   GET /rest/v1/users?select=*&limit=1         -> 401/403 (beklenen: * artık e-postayı da içerir)
--
-- GERİ ALMA (bir şey bozulursa, anında):
--   GRANT SELECT ON public.users TO anon, authenticated;
-- ---------------------------------------------------------------------------
