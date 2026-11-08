# P6 — PostgreSQL geçişi (düzenlenmiş çalışma sürümü)

## Çalışma durumu

- **P5 bellek API'si:** `/events`, `/events/:id`, `/events/:id/registrations`, `/events/:id/availability`. Mevcut iş kuralları korunmuştur.
- **P6 PostgreSQL deneme API'si:** `/events/db`, `/events/db/:id`. GET/POST/DELETE ve ayrı ayrı title, capacity, startsAt, status PATCH işlemleri bulunur.
- P5 ve P6 işlemleri **henüz aynı veriyi kullanmaz**; bu, migration tamamlanana kadar bilinçli bir ayrımdır.
- Registration oluşturma/silme, SoldOut/Open otomatik durum güncellemeleri ve Availability henüz PostgreSQL'e taşınmamıştır.
- `UPDATE capacity` işleminde COUNT kontrolü vardır, fakat kapasite güncelleme ile yeni Registration işlemi arasında **eşzamanlılık güvenliği henüz tamamlanmamıştır**. Sonraki migration adımında aynı Event üzerinde kilitli transaction kullanılmalıdır.

## Katmanlar

```text
/events/*    -> routes/eventRoutes -> controllers/eventController -> services/eventService -> data/store
/events/db/* -> routes/eventRoutes -> controllers/dbEventController -> services/dbEventService -> repositories/eventRepository -> db/pool -> PostgreSQL
```

Status değiştirme mantığı `src/services/eventService.ts` içindeki **mevcut** `updateStatusLogic` fonksiyonunu yeniden kullanır; yeni PostgreSQL Service önce kaydı okur, geçişi doğrular, ardından repository'de `WHERE status = oldStatus` ile günceller. Arada durum değişmişse `409 Conflict` döner.

## Kurulum

1. Proje klasöründe `npm ci` çalıştır.
2. `.env.example` içeriğine göre `.env` dosyası oluştur ve **kendi** PostgreSQL şifreni gir. `.env` Git'e gönderilmez.
3. `event_booking_dev` veritabanında `pe` ve `pr` tablolarının mevcut olması gerekir (önceki P6 SQL çalışmalarındaki şema).
4. `npm run typecheck`, `npm test -- --run`, ardından `npm run dev` çalıştır.
5. `src/api.http` ile istek gönder.

## Güncel test sınırları

`tests/dbEventStatusUpdate.test.ts` ve mevcut DB testleri repository fonksiyonlarını taklit eder; gerçek PostgreSQL'e sorgu göndermez. SQL, foreign key ve eşzamanlı kayıt davranışları için ayrı veritabanı entegrasyon testleri sonraki aşamada gereklidir.

## Bu sürümdeki değişiklikler

- Karışık `eventController.ts` dosyasından P6 endpoint'leri `dbEventController.ts` dosyasına ayrıldı.
- T44-A alan kontrolü korundu: boş gövde, bilinmeyen alanlar, bir istekte birden fazla alan reddedilir.
- T44-B ve T44-C: DB Service ve HTTP üzerinden status geçişi eklendi.
- Repository SQL ve `Date -> ISO` dönüşümleri sadeleştirildi.
- P5 fonksiyonlarının iş mantığı ve orijinal endpoint yolları değiştirilmedi.
- Tesadüfen ZIP'e eklenmiş terminal dökümü çıkarıldı.
