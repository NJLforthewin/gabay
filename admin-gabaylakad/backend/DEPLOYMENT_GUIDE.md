# Admin Backend - Production Deployment Guide

## ✅ Pre-Deployment Checklist

- [ ] All code merged to main/production branch
- [ ] All tests passing
- [ ] Environment variables configured in `.env.production`
- [ ] Database backups created
- [ ] Admin credentials updated in `.env.production`
- [ ] Deployment window scheduled

## 📋 Step-by-Step Deployment Process

### Phase 1: Database Migration (Do This FIRST)

**On Production Server:**

```bash
# 1. SSH into production server
ssh user@production-server

# 2. Navigate to admin backend directory
cd /path/to/admin-gabaylakad/backend

# 3. Pull latest code (if using git)
git pull origin main

# 4. Install/update dependencies
npm install

# 5. Run production database migrations ONLY
npm run migrate:production

# 6. Validate schema after migration
npm run migrate:validate

# Expected output:
# ✓ All admin schema validations passed!
```

**⚠️ If validation FAILS:**
- Do NOT proceed to deployment
- Check error messages carefully
- Review `/logs/` for detailed logs
- Contact database administrator
- Consider rollback (see Rollback Procedure below)

### Phase 2: Build & Deploy Application

**After migration succeeds:**

```bash
# 7. Build TypeScript
npm run build

# 8. Start application (choose one based on your setup):

# Option A: Using systemd (recommended)
sudo systemctl restart gabaylakad-admin-backend

# Option B: Using PM2
pm2 restart gabaylakad-admin-backend

# Option C: Docker
docker-compose up -d gabaylakad-admin-backend
```

### Phase 3: Verify Deployment

```bash
# Check if service is running
sudo systemctl status gabaylakad-admin-backend

# Check application logs
tail -f /logs/all.log

# Test health endpoint
curl https://admin.gabaylakad.app/health

# Expected response:
# {"message": "Admin backend is running", "timestamp": "..." }
```

## 🔄 Rollback Procedure (If Something Goes Wrong)

```bash
# 1. Stop current application
sudo systemctl stop gabaylakad-admin-backend

# 2. Go back to previous version
git checkout HEAD~1

# 3. Rebuild
npm install && npm run build

# 4. Restart
sudo systemctl start gabaylakad-admin-backend

# 5. Verify
curl https://admin.gabaylakad.app/health
```

**Note:** Database rollback requires backup restoration - contact DBA if needed.

## 📊 Environment Variables Required

All these must be set in `.env.production`:

```
# Database
DB_HOST=aws-1-ap-southeast-2.pooler.supabase.com
DB_NAME=postgres
DB_PORT=6543
DB_USER=postgres.xxxxx
DB_PASSWORD=xxxxx
DB_SSL=true

# Server
PORT=6969
NODE_ENV=production
FRONTEND_ORIGIN=https://admin.gabaylakad.app
ADMIN_FRONTEND_URL=https://admin.gabaylakad.app

# Security - MUST BE SET!
JWT_SECRET=use-strong-random-secret-minimum-32-chars
ADMIN_JWT_SECRET=use-strong-random-secret-minimum-32-chars
REFRESH_TOKEN_SECRET=use-strong-random-secret-minimum-32-chars
ADMIN_USERNAME=change-this-in-production
ADMIN_PASSWORD=change-this-strong-password

# Redis
REDIS_HOST=your-redis-host
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password
REDIS_URL=redis://your-redis-url

# Session
SESSION_SECRET=use-strong-random-secret
SESSION_TIMEOUT=86400000

# Logging
LOG_LEVEL=warn
DEBUG_MODE=false
```

## 🚨 Troubleshooting

### Migration fails with "Connection refused"
- Check database is accessible
- Verify credentials in `.env.production`
- Check firewall rules

### Application won't start
- Check logs: `tail -f /logs/error.log`
- Verify all environment variables are set
- Especially check: JWT_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD
- Check database migration actually completed

### Schema validation fails
- Check specific table/column errors in output
- Review migration logs
- Run validation again to see current state

### Admin login fails
- Verify ADMIN_USERNAME and ADMIN_PASSWORD in `.env.production`
- Restart application after changing credentials
- Check logs for authentication errors

## 📝 Post-Deployment

- [ ] Test admin login with new credentials
- [ ] Verify all API endpoints working
- [ ] Check database logs for errors
- [ ] Monitor performance metrics
- [ ] Set up alerts for errors
- [ ] Update deployment status tracking

## 🛠️ Useful Commands

```bash
# Monitor logs in real-time
tail -f /logs/all.log

# Check database tables
npm run migrate:validate

# Test database connection
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -c "SELECT 1"

# Restart service
sudo systemctl restart gabaylakad-admin-backend

# View service status
sudo systemctl status gabaylakad-admin-backend
```
