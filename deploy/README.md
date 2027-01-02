# Demo server install

Runs the ERPNext demo in Docker, capped at 2 GB of memory and 1 CPU core in total. It listens only on `127.0.0.1:8090`.

    cp homeworkerp.slice /etc/systemd/system/ && systemctl daemon-reload
    ./build-image.sh
    ./install.sh

The Administrator password is `ADMIN_PASSWORD` in `.env`, which only root can read.

- **Stop:** `docker compose stop`
- **Start:** `docker compose up -d`
- **Remove everything, including data:** `docker compose down -v`, then delete the slice file and this folder.

This is a demo setup. It has no automatic backups.

## Update

Copy the new version of this repository over the old one, keep `deploy/.env`, then:

    ./build-image.sh
    ./update.sh

It makes a backup first. To undo, put the old image tag back in `compose.yml`, run `docker compose up -d` and restore that backup with `bench restore`.

## Phone app logins for the demo

This creates one invented login per role, sets a new shared password and prints it. Running it again changes the password and signs every demo phone out.

    docker compose run --rm -T backend bench --site demo.localhost execute homework_furniture.demo.phone_users

## Web address

Point the name at the server first, then run `./add-domain.sh your.host.name`. It adds one nginx site with HTTPS and leaves the others alone.
