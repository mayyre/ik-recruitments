# Recruitment Project

Bu depo, İnsan Kaynakları (İK) süreçlerini yönetecek bir Django tabanlı servis için iskelet kod içerir. Amaç: verilen gereksinimler doğrultusunda Django + PostgreSQL + Celery + Docker Compose ile çalışacak bir proje iskeleti sağlamak.

![CI](https://github.com/your-username/your-repo/workflows/CI/badge.svg)

Özellikler (ilk teslimat):
- Django proje iskeleti (`backend/`)
- `core` uygulaması için modeller iskeleti
- Celery entegrasyonu ve periyodik görev (iş ilanlarını pasife çekme)
- Dockerfile ve `docker-compose.yml` (web, db, redis, celery)
- `reports/` klasörü (PDF raporlarının kaydedileceği yer)
- Örnek veri yükleme scripti
- Temel logging ayarları

Nasıl çalıştırılır (özet):
1. Docker ve Docker Compose yüklü olmalı.
2. Proje kökünde `docker-compose up --build` çalıştırın.

Dikkat edilecekler (başlangıç):
- `backend/.env` dosyasını düzenleyin veya `.env.example` kopyalayın.
- İlk migrate ve seed için:

İlk migrate ve seed için (örnek):

```powershell
docker compose exec web python manage.py migrate
docker compose exec web python scripts/seed.py
```

Testleri yerel olarak çalıştırmak için (container içinde):

```powershell
docker compose exec web pytest -q
```

Notlar:
- CI: Projeye eklenen `.github/workflows/ci.yml` GitHub Actions workflow'u testleri çalıştırır (Postgres ve Redis servisleriyle).
- PDF CV parsing genişletilmesi için `pdfminer.six` gibi paketler eklenebilir. Şu an basit text-based parsing uygulanmıştır.

Permissions & Logging
---------------------

Kısa özet:

- Projedeki ``IsHRForClient`` izin sınıfı şu kuralları uygular:
	- Eğer user `is_superuser` ise tüm istekler kabul edilir.
	- Aksi halde user'ın `HRUserProfile`'ı olmalı ve sadece `HRUserProfile.allowed_clients` içinde olan `client_company` kayıtlara erişim izni verilir.
	- Object-level izinlerde ayrıca `obj.hr_company == profile.hr_company` doğrulanır.

- `JobPosting` oluşturma/güncelleme akışı:
	- Normal HR kullanıcıları için `hr_company` otomatik olarak `HRUserProfile.hr_company` ile set edilir.
	- Superuser'lar `hr_company`'yi doğrudan payload ile belirleyebilir.

- Logging:
	- Yetkisiz veya doğrulanmamış istekler izin kontrolü sırasında loglanır (INFO/WARNING seviyelerinde).
	- Serializer tarafında izin reddi durumlarında (PermissionDenied) kısa ama açıklayıcı mesajlar dönülür; aynı zamanda olay loglanır.

Bu davranışlar tests ile doğrulanmıştır ve hata mesajları istemciye `detail` alanı veya JSON alanları şeklinde geri döner. Üretimde daha gelişmiş izleme için Sentry veya benzeri sistemler entegre edilebilir.

Daha fazla detay için `backend/README.md` dosyasına bakın.