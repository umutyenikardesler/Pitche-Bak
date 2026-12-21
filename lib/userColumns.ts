/**
 * `users` tablosundan okunabilecek (herkese açık) sütunlar.
 *
 * `select("*")` KULLANMAYIN: e-posta sütunu tablodan okunamaz hale getirilecek
 * (bkz. supabase/deferred/lock_users_email.sql) ve o zaman `*` "permission
 * denied" ile patlar. Başkasının profilini okurken de e-posta zaten
 * gerekmiyor; kendi e-postanız için `supabase.auth.getUser()` yeterli.
 *
 * Tabloya yeni bir sütun eklenirse buraya VE aynı SQL dosyasındaki GRANT
 * listesine eklenmelidir.
 */
export const PUBLIC_USER_COLUMNS =
  'id, name, surname, age, height, weight, description, created_at, profile_image, role';
