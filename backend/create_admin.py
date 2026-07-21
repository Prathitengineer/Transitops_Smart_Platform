import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "transitops_api.settings")
django.setup()

from accounts.models import User

if not User.objects.filter(email="admin@transitops.com").exists():
    User.objects.create_superuser("admin@transitops.com", "admin123")
    print("Superuser created: admin@transitops.com / admin123")
else:
    print("Superuser already exists.")
