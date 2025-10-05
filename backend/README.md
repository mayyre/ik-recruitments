# Backend README (TR)

Bu klasör Django backend uygulamasının başlangıç iskeletini içerir.

Önkoşullar
- Docker ve Docker Compose

Hızlı Başlangıç
1. Kök dizinde `.env` dosyası oluşturun (ör. `backend/.env`) veya `.env.example` kopyalayın ve değerleri düzenleyin.
2. Tüm servisleri ayağa kaldırmak için:

```powershell
docker-compose up --build
```

3. Django yönetici paneline erişmek için: http://localhost:8888/admin

Seed verisini yüklemek için (container içinde):

```powershell
# bir kere container çalışırken
docker-compose exec web python manage.py migrate
docker-compose exec web python scripts/seed.py
```

Geliştirme amaçlı doğrudan Django sunucusunu çalıştırmak isterseniz (container içinde):

```powershell
docker-compose exec web python manage.py runserver 0.0.0.0:8888
```

Test çalıştırma (lokalde):

```powershell
# backend klasöründe
pytest
```

Notlar
- Celery worker ve beat servisleri `docker-compose.yml` içinde tanımlıdır.
- Raporlar `backend/reports/` klasörüne kaydedilir. Şu an placeholders (metin dosyaları). LaTeX ile PDF üretimi eklenecek.

Admin / erişim sorunları için hızlı kontrol listesi:

1. Gerekli paketleri yükleyin (örn. django-celery-beat):

```powershell
docker compose exec web pip install django-celery-beat
```

2. Migrationları oluşturun ve uygulayın:

```powershell
docker compose exec web python manage.py makemigrations
docker compose exec web python manage.py migrate
```

3. Süper kullanıcı oluşturun (admin login):

```powershell
docker compose exec web python manage.py createsuperuser
```

4. Statik dosyaları toplayın (admin arayüzü için):

```powershell
docker compose exec web python manage.py collectstatic --noinput
```

5. Web servisini yeniden başlatın:

```powershell
docker compose restart web
```

Eğer hata devam ederse, `docker compose logs web -f` çıktısını paylaşın; bağlantı, database veya diğer konfigürasyon hatalarını birlikte inceleyelim.

Production (kısa notlar)
-----------------------
Projeyi üretime alırken aşağıdaki adımları izleyin:

1. `.env.production` dosyasını projeye ekleyin (örnek: repo kökünde `.env.production.example` mevcut). Bu dosyada güçlü bir `SECRET_KEY` ve `DEBUG=0` değerleri olmalı.
2. Gerekli environment değişkenlerini ayarladıktan sonra konteynerleri yeniden build edin:

```powershell
docker compose build --no-cache web
docker compose up -d
```

3. `python manage.py migrate` ve `python manage.py collectstatic --noinput` komutlarını çalıştırın.
4. HTTPS sonlandırma (load balancer veya reverse-proxy) ile birlikte `SECURE_SSL_REDIRECT` ve HSTS ayarlarını etkinleştirin.
