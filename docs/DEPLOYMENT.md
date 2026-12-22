# Deployment Guide

## Environments
- **Local**: `docker compose up -d --build`
- **Production-like**: `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build`

## Production Architecture
- **HTTPS Reverse Proxy**: Nginx (`docs/deployment/nginx.conf`) terminates TLS 1.2/1.3, enforces HSTS, and proxies `/api/` to `api:4000` and `/` to `web:3000`.
- **Private Network Isolation**: `postgres`, `redis`, and `analytics` expose no public host ports in `docker-compose.prod.yml`.
- **Database Backups**:
  - Backup: `./docs/deployment/backup.sh`
  - Restore: `./docs/deployment/restore.sh backups/propertysphere_YYYYMMDDTHHMMSSZ.sql.gz`

## Required Manual Actions Before Going Live
1. Provision a Linux VM or managed container host with DNS pointing to the host IP.
2. Place TLS certificates (`fullchain.pem`, `privkey.pem`) in `./certs/`.
3. Set strong production secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ANALYTICS_INTERNAL_API_KEY`, `DATABASE_URL`) in the host secret manager or `.env` with `ENABLE_DEMO_SEED=false` and `COOKIE_SECURE=true`.
4. Configure GitHub Environment `production` with required reviewers for `.github/workflows/cd.yml`.
