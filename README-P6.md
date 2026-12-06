# Event Booking API

Express, TypeScript ve PostgreSQL ile geliştirilmiş etkinlik rezervasyon API'si. Etkinlik oluşturma ve güncelleme, kayıt ekleme ve silme, kapasite kontrolü ve müsaitlik sorgulama işlemlerini içerir.

## Özellikler

- `/events` altında etkinlik CRUD, kayıt ve müsaitlik uç noktaları
- Aynı etkinliğin son koltuğuna gelen eşzamanlı isteklerde satır kilidi ve transaction ile kapasite koruması
- Kayıt eklenince `SoldOut`, yer açılınca `Open` durumuna otomatik geçiş
- Kapasite değişince kayıt sayısına göre `Open` ve `SoldOut` durumlarının güncellenmesi
- PostgreSQL migration ve izole veritabanında entegrasyon testleri

`/events/db` yolları önceki API sürümüyle uyumluluk için tutulmuştur. `/events` ile aynı PostgreSQL verisini kullanırlar; PATCH isteğinde tek alan kabul eder ve `{ "id": 1 }` döndürürler. Ana `/events/:id` PATCH yolu birden fazla alanı tek transaction içinde günceller ve etkinliği döndürür.

## Kurulum

Node.js 20.12+ ve PostgreSQL gerekir. `.env.example` dosyasını `.env` olarak kopyalayıp kendi bağlantı bilgilerini girin. `PGDATABASE` ile belirtilen boş veritabanını PostgreSQL'de oluşturun. Sonra:

```bash
npm ci
npm run migrate
npm run typecheck
npm run dev
```

`npm run migrate`, `migrations` klasöründeki henüz uygulanmamış SQL dosyalarını çalıştırır. API varsayılan olarak `http://localhost:3000` adresinde başlar; `PORT` ile değiştirilebilir.

## Örnek akış

```http
POST /events
Content-Type: application/json

{"title":"Backend Workshop","capacity":2,"status":"Draft","startsAt":"2027-01-15T17:00:00Z"}
```

Yanıttaki `id` ile `PATCH /events/:id` isteğinde `{"status":"Open"}` gönderin. Ardından `POST /events/:id/registrations` isteğinde `{"name":"Ayşe","email":"ayse@example.com"}` gönderin. `GET /events/:id/availability` kalan koltukları gösterir. Çalıştırılabilir sıralı örnekler [src/api.http](src/api.http) içindedir.

Diğer yollar: `GET /health`, `GET /health/db`, `GET /events`, `GET /events/:id`, `DELETE /events/:id`, `GET /events/:id/registrations`, `DELETE /events/:eventId/registrations/:registrationId`.

## Testler

```bash
npm run typecheck
npm run build
npm run test:postgres
```

`test:postgres` için `CREATEDB` yetkisi gerekir. Komut benzersiz bir `event_booking_test_*` veritabanı oluşturur, migration'ı uygular ve testleri orada çalıştırır. Test veritabanını inceleme için geride bırakır. `npm test -- --run` komutu PostgreSQL entegrasyon testleri için uygun değildir; bu testler özel test veritabanı olmadan veri değiştirmeyi reddeder.

## Kapsam

Bu proje eğitim ve portföy amaçlıdır. Kimlik doğrulama ve yetkilendirme bulunmadığından kayıtların ad ve e-posta bilgileri okunabilir, değişiklik yapan kişi doğrulanmaz. Gerçek kişisel verilerle veya herkese açık üretim ortamında kullanılmadan önce erişim kontrolü eklenmelidir. Veritabanına API dışından yazan istemcilerin kapasite kuralını korumak için aynı etkinlik satırını kilitlemesi gerekir.
