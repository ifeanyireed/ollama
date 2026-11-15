# Backup & Disaster Recovery Procedure

Database durability and recovery are part of the core infrastructure. Never assume a backup succeeded without verifying the archive file size and integrity.

## 1. Creating a Manual Backup
Run the backup script:
```bash
./scripts/backup.sh
```
This generates a compressed SQL dump in `./backups/local_ai_backup_<TIMESTAMP>.sql.gz`.

## 2. Listing Existing Backups
```bash
ls -lh ./backups/*.sql.gz
```

## 3. Restoring from a Backup
To restore a specific backup into `local_ai`:

```bash
# 1. Stop the application services
./scripts/stop.sh

# 2. Terminate existing database connections
psql -h localhost -d postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'local_ai' AND pid <> pg_backend_pid();"

# 3. Drop and recreate the database
dropdb -h localhost local_ai
createdb -h localhost local_ai

# 4. Restore the gzipped SQL archive
gunzip -c ./backups/local_ai_backup_<TIMESTAMP>.sql.gz | psql -h localhost -d local_ai

# 5. Restart application services
./scripts/start.sh
```

## 4. Retention Policy
`./scripts/backup.sh` automatically retains 14 days of daily backups, pruning older archives.
