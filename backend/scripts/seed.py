import os
from datetime import datetime, timedelta
import argparse

import django

# allow running the seed with a --force flag from the command line to clear
# previously created seed data and re-create it
parser = argparse.ArgumentParser(description="Seed the database with example data")
parser.add_argument("--force", action="store_true", help="Clear seeded data and re-run the seed")
args = parser.parse_args()

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "project.settings")
django.setup()

from django.contrib.auth.models import User

from apps.core.models import (Activity, Candidate, ClientCompany, Education,
                              HRCompany, HRUserProfile, JobPosting, Status,
                              WorkExperience)

# Create sample data
if not HRCompany.objects.exists():
    hr1 = HRCompany.objects.create(name="X Şirketi")
    hr2 = HRCompany.objects.create(name="Y Şirketi")
    cA = ClientCompany.objects.create(name="A")
    cB = ClientCompany.objects.create(name="B")

    user = User.objects.create_user("ikuser", password="password")
    profile = HRUserProfile.objects.create(user=user, hr_company=hr1)
    profile.allowed_clients.set([cA, cB])

    # Additional HR users with different allowed clients
    user_x_only_a = User.objects.create_user("x_only_a", password="password")
    profile_x_only_a = HRUserProfile.objects.create(user=user_x_only_a, hr_company=hr1)
    profile_x_only_a.allowed_clients.set([cA])

    user_y = User.objects.create_user("y_user", password="password")
    profile_y = HRUserProfile.objects.create(user=user_y, hr_company=hr2)
    profile_y.allowed_clients.set([cA, cB])

    should_seed = args.force or not HRCompany.objects.exists()

    if should_seed:
        if args.force:
            print("--force detected: clearing previously seeded data (only seed-related models)")
            # remove users created by seed (do not blindly delete all users)
            User.objects.filter(username__in=["ikuser", "x_only_a", "y_user"]).delete()
            # clear related profile and domain models
            HRUserProfile.objects.all().delete()
            Activity.objects.all().delete()
            Status.objects.all().delete()
            Education.objects.all().delete()
            WorkExperience.objects.all().delete()
            Candidate.objects.all().delete()
            JobPosting.objects.all().delete()
            ClientCompany.objects.all().delete()
            HRCompany.objects.all().delete()

        hr1 = HRCompany.objects.create(name="X Şirketi")
        hr2 = HRCompany.objects.create(name="Y Şirketi")
        cA = ClientCompany.objects.create(name="A")
        cB = ClientCompany.objects.create(name="B")

        user = User.objects.create_user("ikuser", password="password")
        profile = HRUserProfile.objects.create(user=user, hr_company=hr1)
        profile.allowed_clients.set([cA, cB])

        # Additional HR users with different allowed clients
        user_x_only_a = User.objects.create_user("x_only_a", password="password")
        profile_x_only_a = HRUserProfile.objects.create(user=user_x_only_a, hr_company=hr1)
        profile_x_only_a.allowed_clients.set([cA])

        user_y = User.objects.create_user("y_user", password="password")
        profile_y = HRUserProfile.objects.create(user=user_y, hr_company=hr2)
        profile_y.allowed_clients.set([cA, cB])

        JobPosting.objects.create(
            hr_company=hr1,
            client_company=cA,
            code="A-001",
            title="Yazılım Mühendisi",
            close_date=datetime.utcnow() + timedelta(days=10),
        )
        JobPosting.objects.create(
            hr_company=hr1,
            client_company=cB,
            code="B-001",
            title="Satış Uzmanı",
            close_date=datetime.utcnow() + timedelta(days=5),
        )

        cand = Candidate.objects.create(
            first_name="Ahmet", last_name="Yılmaz", email="ahmet@example.com", created_by=user, created_hr_company=hr1
        )
        Education.objects.create(
            candidate=cand, school="İTÜ", degree="Lisans", start_date="2010-09-01", end_date="2014-06-01"
        )
        WorkExperience.objects.create(
            candidate=cand, company="Acme", position="Developer", start_date="2015-01-01", end_date="2019-01-01"
        )

        Activity.objects.get_or_create(name="Telefon araması yapıldı")
        Activity.objects.get_or_create(name="Mail gönderildi")
        Activity.objects.get_or_create(name="Test gönderildi")
        Status.objects.get_or_create(name="Aktivite tamamlandı")
        Status.objects.get_or_create(name="Olumlu")
        Status.objects.get_or_create(name="Olumsuz")

        # Additional client companies and job postings
        cK = ClientCompany.objects.create(name="K")
        cM = ClientCompany.objects.create(name="M")
        JobPosting.objects.create(hr_company=hr2, client_company=cK, code="K-001", title="Pazarlama Uzmanı", close_date=datetime.utcnow() + timedelta(days=20))
        JobPosting.objects.create(hr_company=hr2, client_company=cM, code="M-001", title="Finans Analisti", close_date=datetime.utcnow() + timedelta(days=15))
        print("Seed data oluşturuldu")
    else:
        print("Zaten veri var, seed atlanıyor (kaldırmak için --force kullanın)")
