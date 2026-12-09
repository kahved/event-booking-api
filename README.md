# Event Booking API

Etkinlik oluşturmak, katılımcı kaydetmek ve kalan kontenjanı görmek için geliştirilmiş bir REST API. Node.js, Express, TypeScript ve PostgreSQL kullanır.

Bu README, API'yi **yerel ortamda** çalıştırıp istek ve yanıtlarını incelemek içindir. Canlı demo bağlantısı gerekmez.

## 1. Veritabanı ve uygulamayı hazırlama

Node.js 20.12+ ve PostgreSQL gerekir. Önce PostgreSQL'de boş bir veritabanı oluşturun; örneğin `event_booking_dev`. `.env.example` dosyasını `.env` olarak kopyalayıp bağlantı bilgilerinizi girin. `PGDATABASE`, oluşturduğunuz veritabanının adı olmalıdır.

```bash
npm ci
npm run migrate
npm run dev
```

`npm run migrate`, [migration dosyasındaki](migrations/1794352372173_initial-schema.sql) `pe` (etkinlik) ve `pr` (katılımcı kaydı) tablolarını mevcut veritabanında oluşturur. API veritabanının kendisini oluşturmaz. Uygulama varsayılan olarak `http://localhost:3000` adresinde çalışır.

## 2. API çalışıyor mu?

```http
GET http://localhost:3000/health
```

Yanıt (`200 OK`):

```json
{"status":"ok"}
```

Bu yol yalnızca API sürecini kontrol eder. Veritabanı bağlantısını da kontrol etmek için `GET http://localhost:3000/health/db` isteğini gönderin. Başarılı yanıt `{"status":"ok","database":"event_booking_dev"}` biçimindedir; `database` alanı sizin veritabanı adınız olur.

## 3. Etkinlik oluşturma

```http
POST http://localhost:3000/events
Content-Type: application/json

{
  "title": "Backend Workshop",
  "capacity": 2,
  "status": "Draft",
  "startsAt": "2027-01-15T17:00:00Z"
}
```

Örnek yanıt (`201 Created`):

```json
{
  "id": 1,
  "title": "Backend Workshop",
  "capacity": 2,
  "status": "Draft",
  "startsAt": "2027-01-15T17:00:00.000Z",
  "registeredCount": 0
}
```

`id` her veritabanında farklı olabilir. Aşağıdaki `1` değerini kendi yanıtınızdaki `id` ile değiştirin. `Draft` durumundaki etkinliğe kayıt yapılamaz; önce açılması gerekir.

## 4. Etkinliği kayda açma

```http
PATCH http://localhost:3000/events/1
Content-Type: application/json

{"status":"Open"}
```

Yanıt (`200 OK`), güncellenmiş etkinliği `status: "Open"` değeriyle döndürür.

## 5. Katılımcı kaydetme

```http
POST http://localhost:3000/events/1/registrations
Content-Type: application/json

{
  "name": "Ayşe",
  "email": "ayse@example.com"
}
```

Örnek yanıt (`201 Created`):

```json
{
  "id": 1,
  "eventId": 1,
  "name": "Ayşe",
  "email": "ayse@example.com",
  "registeredAt": "2027-01-01T12:00:00.000Z"
}
```

`id` ve `registeredAt` örnek değerlerdir; her istekte değişir. Aynı e-posta adresi aynı etkinliğe yeniden kaydedilirse `409 Conflict` ve `{"message":"Zaten kayıt yaptırdınız."}` döner.

## 6. Kontenjan ve dolu etkinlik

```http
GET http://localhost:3000/events/1/availability
```

Kapasitesi 2 olan etkinlikte ilk kayıttan sonraki yanıt (`200 OK`):

```json
{
  "eventId": 1,
  "status": "Open",
  "capacity": 2,
  "registeredCount": 1,
  "remainingSeats": 1,
  "canRegister": true
}
```

Farklı bir e-posta adresiyle ikinci kişi kaydolduğunda son yer dolar. API etkinliği otomatik olarak `SoldOut` yapar; müsaitlik yanıtında `remainingSeats: 0` ve `canRegister: false` görünür. Bundan sonra gelen kayıt isteği `400 Bad Request` ve `{"message":"Etkinliğe kayıt yapılamaz"}` döndürür.

Bir kayıt silinirse (`DELETE /events/1/registrations/:registrationId`) yer yeniden açılır ve durum `Open` olur. Aynı anda gelen kayıt isteklerinde PostgreSQL transaction ve satır kilidi kapasite aşımını önler.

## Diğer işlemler

| İstek | Ne yapar? |
| --- | --- |
| `GET /events` | Etkinlikleri listeler. |
| `GET /events/:id` | Bir etkinliğin ayrıntısını getirir. |
| `PATCH /events/:id` | Başlık, kapasite, tarih veya durumu günceller. |
| `DELETE /events/:id` | Kayıtları olmayan etkinliği siler. |
| `GET /events/:id/registrations` | Katılımcı kayıtlarını listeler. |

Yanıt biçimi başarılı işlemde ilgili JSON verisi, doğrulama veya iş kuralı hatasında `{"message":"..."}` şeklindedir. Silme işlemi başarılı olursa `204 No Content` döner.

## Testler ve sınırlar

```bash
npm run typecheck
npm run build
npm run test:postgres
```

`test:postgres` ayrı test veritabanı oluşturmak için PostgreSQL `CREATEDB` yetkisi ister. Daha ayrıntılı açıklama [proje dokümantasyonunda](README-P6.md) bulunur.

Bu bir eğitim ve portföy projesidir; üretim kullanımı için hazır değildir. Kimlik doğrulama ve yetkilendirme bulunmadığından kayıtların ad ve e-posta bilgileri okunabilir. Yalnızca sahte verilerle kullanın. Son entegrasyon aşamalarında AI destekli geliştirme araçlarından yararlandım ve sonuçları PostgreSQL entegrasyon testleriyle doğruladım.
