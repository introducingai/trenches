# VM deployment (staging only)
Initial target: 2 shared vCPUs, 4 GiB RAM, 50 GB SSD, public IPv4, Ubuntu 24.04.
Install Docker Engine and Compose plugin; restrict SSH to keys, expose TCP 80/443 and optionally UDP 443.
Copy .env.example to .env (chmod 600), configure real staging DNS names, and point A records at the VM.
Run docker compose config, docker compose build, docker compose up -d from this directory.
Do not use production DNS until existing database export/import, runtime bindings, wallet settings, smoke tests and rollback are verified.
The named field-data volume persists SQLite. Never run compose down -v.
This initial package covers Field and Storefront only. Cut Room requires a separate runtime and storage compatibility pass. Do not assume Supabase or Worker bindings can be removed without migration.
Archive and indexing remain disabled until verified chain configuration is supplied.
Build images in CI before production to avoid exhausting the small VM.
