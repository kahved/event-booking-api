# P6-T47 - eşzamanlılık düzenlemesi

Kaynak: Kullanıcının `event-booking-api(4).zip` projesi.

## Değişen dosyalar
- `src/repositories/eventRepository.ts`: Yalnızca `updateEventCapacityInDB` fonksiyonu değiştirildi. Artık `pool.connect()` ile tek bağlantı üzerinde `BEGIN`, `SELECT ... FOR UPDATE`, `COUNT`, `UPDATE`, `COMMIT` yürütüyor. Hata ve erken dönüşlerde `ROLLBACK`; her durumda `release()` çalışıyor.
- `scripts/verify-db-concurrency.mjs`: Çalışan API ve gerçek PostgreSQL ile iki yarış durumunu doğrular. Test Event'lerini veritabanında bırakır.

## Neden?
Registration ekleme işlemi önce `pe` satırını kilitliyor; kapasite değiştirme işlemi de aynı satırı **kayıtları saymadan önce** kilitlemeli. Bu, PostgreSQL'in varsayılan `READ COMMITTED` düzeyindeki işlemler için geçerlidir. Veritabanına doğrudan yazan başka istemcilerin de aynı kurala uyması gerekir.

## Kullanım
```powershell
npm ci
npm run typecheck
npm test -- --run
npm run dev
```
İkinci bir terminalde:
```powershell
node scripts/verify-db-concurrency.mjs
```

Not: Henüz gerçek PostgreSQL üzerinde ve proje bağımlılıklarıyla bu ortamda çalıştırılmadı. Test Event'leri kalıcıdır. `status` ile kapasitenin tutarlılığı (ör. kapasitenin son kayıt sayısına indirilmesi halinde `Open`/`SoldOut`) ayrı bir iş kuralı kararıdır ve bu dar kapsamlı yamaya dahil edilmedi.
