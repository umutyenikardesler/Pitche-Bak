-- E-posta gizliliği, 1. adım: e-postaya doğrudan erişmeden çalışan fonksiyonlar.
--
-- Arka plan: users tablosunun SELECT politikası "herkes okuyabilir" ve e-posta
-- sütunu da tabloda. Yani uygulamaya gömülü herkese açık anahtarla (giriş
-- yapmadan bile) tüm kullanıcıların e-postaları çekilebiliyor.
--
-- Bu dosya YALNIZCA EKLEME yapar; mevcut hiçbir şeyi kısıtlamaz, yayındaki
-- uygulamalar aynen çalışmaya devam eder. Yeni uygulama sürümü e-postayı artık
-- tablodan değil bu fonksiyonlardan okuyor. Sütunu kapatan asıl adım ayrı:
-- supabase/deferred/lock_users_email.sql (yeni sürüm yaygınlaştıktan SONRA).
--
-- SIRA: Önce bu dosyayı uygula, sonra yeni uygulama sürümünü yayınla.

-- ---------------------------------------------------------------------------
-- email_exists: "bu e-posta ile kayıt var mı?" -> yalnızca true/false.
--
-- Kayıt ve "şifremi unuttum" ekranları kontrolü eskiden users tablosunu
-- e-postaya göre sorgulayarak yapıyordu (ilike ile; % ve _ joker olduğu için
-- "a%" gibi bir aramayla adresler harf harf tahmin edilebiliyordu). Burada
-- tam eşleşme (büyük/küçük harf duyarsız) yapılıyor ve e-posta geri
-- dönmüyor. Giriş yapmamış kullanıcı da çağırabilmeli (kayıt ekranı).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.email_exists(p_email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    WHERE lower(btrim(u.email)) = lower(btrim(p_email))
  );
$$;

REVOKE ALL ON FUNCTION public.email_exists(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.email_exists(text) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- admin_list_users: admin ekranındaki kullanıcı listesi (e-posta dahil).
--
-- Yalnızca role = 'admin' olan oturum çağırabilir; diğerleri hata alır. En
-- son kaydolan en üstte. Toplam sayı için istemci users tablosunu yalnızca
-- id sütunuyla sayıyor.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_list_users(
  p_limit integer DEFAULT 14,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  name text,
  surname text,
  email text,
  created_at timestamp without time zone
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.users a
    WHERE a.id = auth.uid() AND a.role = 'admin'
  ) THEN
    RAISE EXCEPTION 'admin yetkisi gerekli' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT u.id::uuid,
         u.name::text,
         u.surname::text,
         u.email::text,
         u.created_at::timestamp without time zone
  FROM public.users u
  ORDER BY u.created_at DESC NULLS LAST, u.id DESC
  LIMIT greatest(p_limit, 0)
  OFFSET greatest(p_offset, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_users(integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users(integer, integer) TO authenticated;

NOTIFY pgrst, 'reload schema';
