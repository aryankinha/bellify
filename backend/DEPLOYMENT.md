# Bellify Backend - Deployment Guide

## Fedora/RHEL Production Deployment

This guide covers deploying the Bellify backend on Fedora/RHEL systems.

### Step 1: System Setup

```bash
# Update system
sudo dnf update -y

# Install Node.js
sudo dnf module install nodejs:18 -y

# Verify installation
node --version
npm --version
```

### Step 2: Install MongoDB

```bash
# Add MongoDB repository
cat <<EOF | sudo tee /etc/yum.repos.d/mongodb-org-7.0.repo
[mongodb-org-7.0]
name=MongoDB Repository
baseurl=https://repo.mongodb.org/yum/redhat/\$releasever/mongodb-org/7.0/x86_64/
gpgcheck=1
enabled=1
gpgkey=https://www.mongodb.org/static/pgp/server-7.0.asc
EOF

# Install MongoDB
sudo dnf install mongodb-org -y

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Verify MongoDB is running
sudo systemctl status mongod
```

### Step 3: Install yt-dlp and ffmpeg

```bash
# Install dependencies
sudo dnf install -y python3-pip ffmpeg

# Install yt-dlp
sudo pip3 install yt-dlp

# OR download binary
sudo curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp
sudo chmod a+rx /usr/local/bin/yt-dlp

# Verify installations
yt-dlp --version
ffmpeg -version
```

### Step 4: Setup Application

```bash
# Create app directory
sudo mkdir -p /var/www/bellify-backend
cd /var/www/bellify-backend

# Clone or upload your code
# (assuming code is already here)

# Install dependencies
npm install --production

# Create storage directory
mkdir -p storage/audio

# Setup environment
cp .env.example .env
nano .env  # Edit with production values
```

### Step 5: Configure Environment

Edit `/var/www/bellify-backend/.env`:

```env
PORT=3000
NODE_ENV=production
BASE_URL=https://api.yourdomain.com

MONGO_URI=mongodb://localhost:27017/bellify

JWT_SECRET=<generate-strong-secret-here>

YOUTUBE_API_KEY=<your-youtube-api-key>

MAX_CONCURRENT_DOWNLOADS=2
AUDIO_STORAGE_PATH=./storage/audio

ALLOWED_ORIGINS=https://yourdomain.com
```

### Step 6: Install and Configure PM2

```bash
# Install PM2 globally
sudo npm install -g pm2

# Start application
pm2 start src/server.js --name bellify-backend

# Configure PM2 to start on boot
pm2 startup systemd
# Run the command that PM2 outputs

# Save PM2 configuration
pm2 save

# Verify app is running
pm2 status
pm2 logs bellify-backend
```

### Step 7: Configure Firewall

```bash
# Allow HTTP and HTTPS
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https

# Allow custom port (if not using reverse proxy)
sudo firewall-cmd --permanent --add-port=3000/tcp

# Reload firewall
sudo firewall-cmd --reload
```

### Step 8: Setup Nginx Reverse Proxy (Optional but Recommended)

```bash
# Install Nginx
sudo dnf install nginx -y

# Create Nginx configuration
sudo nano /etc/nginx/conf.d/bellify.conf
```

Add this configuration:

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    client_max_body_size 10M;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location /audio/ {
        proxy_pass http://localhost:3000/audio/;
        proxy_http_version 1.1;
        proxy_set_header Range $http_range;
        proxy_set_header If-Range $http_if_range;
        proxy_buffering off;
    }
}
```

```bash
# Test Nginx configuration
sudo nginx -t

# Start Nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

### Step 9: Setup SSL with Let's Encrypt

```bash
# Install Certbot
sudo dnf install certbot python3-certbot-nginx -y

# Obtain SSL certificate
sudo certbot --nginx -d api.yourdomain.com

# Auto-renewal is configured automatically
sudo certbot renew --dry-run
```

### Step 10: Cloudflare Tunnel Setup

Alternative to Nginx reverse proxy:

```bash
# Add Cloudflare GPG key
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /etc/apt/keyrings/cloudflare-main.gpg >/dev/null

# Install cloudflared
sudo dnf install cloudflared -y

# Login to Cloudflare
cloudflared tunnel login

# Create tunnel
cloudflared tunnel create bellify-backend

# Create config file
sudo mkdir -p /etc/cloudflared
sudo nano /etc/cloudflared/config.yml
```

Add this configuration:

```yaml
tunnel: <your-tunnel-id>
credentials-file: /root/.cloudflared/<your-tunnel-id>.json

ingress:
  - hostname: api.yourdomain.com
    service: http://localhost:3000
  - service: http_status:404
```

```bash
# Install service
sudo cloudflared service install

# Start service
sudo systemctl start cloudflared
sudo systemctl enable cloudflared

# Check status
sudo systemctl status cloudflared
```

### Step 11: Setup Log Rotation

```bash
# Create log directory
sudo mkdir -p /var/www/bellify-backend/logs

# Create logrotate configuration
sudo nano /etc/logrotate.d/bellify-backend
```

Add:

```
/var/www/bellify-backend/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    missingok
    sharedscripts
    postrotate
        pm2 reloadLogs
    endscript
}
```

### Step 12: Monitoring and Maintenance

```bash
# View PM2 logs
pm2 logs bellify-backend

# View real-time logs
pm2 logs bellify-backend --lines 100

# Monitor resources
pm2 monit

# Check MongoDB status
sudo systemctl status mongod

# View MongoDB logs
sudo tail -f /var/log/mongodb/mongod.log

# Restart application
pm2 restart bellify-backend

# Update application
cd /var/www/bellify-backend
git pull  # or upload new files
npm install --production
pm2 restart bellify-backend
```

### Security Hardening

```bash
# Set proper file permissions
sudo chown -R $USER:$USER /var/www/bellify-backend
chmod 600 /var/www/bellify-backend/.env

# Configure SELinux (if enabled)
sudo setsebool -P httpd_can_network_connect 1

# Install fail2ban
sudo dnf install fail2ban -y
sudo systemctl start fail2ban
sudo systemctl enable fail2ban
```

### Backup Strategy

```bash
# Backup MongoDB
mongodump --out=/backup/mongodb/$(date +%Y%m%d)

# Backup audio files
tar -czf /backup/audio-$(date +%Y%m%d).tar.gz /var/www/bellify-backend/storage/audio

# Setup cron job for automatic backups
crontab -e
```

Add:

```cron
# Daily MongoDB backup at 2 AM
0 2 * * * mongodump --out=/backup/mongodb/$(date +\%Y\%m\%d)

# Weekly audio backup at 3 AM on Sunday
0 3 * * 0 tar -czf /backup/audio-$(date +\%Y\%m\%d).tar.gz /var/www/bellify-backend/storage/audio
```

### Troubleshooting

**Application won't start:**
```bash
pm2 logs bellify-backend --err
```

**MongoDB connection issues:**
```bash
sudo systemctl status mongod
sudo journalctl -u mongod -f
```

**Port already in use:**
```bash
sudo lsof -i :3000
sudo kill -9 <PID>
```

**yt-dlp not working:**
```bash
which yt-dlp
sudo pip3 install --upgrade yt-dlp
```

**Check disk space:**
```bash
df -h
du -sh /var/www/bellify-backend/storage/audio
```

### Performance Tuning

**Increase Node.js memory limit:**

```bash
pm2 delete bellify-backend
pm2 start src/server.js --name bellify-backend --max-memory-restart 1G
pm2 save
```

**MongoDB performance:**

```bash
# Edit MongoDB config
sudo nano /etc/mongod.conf
```

Add:

```yaml
storage:
  wiredTiger:
    engineConfig:
      cacheSizeGB: 2
```

```bash
sudo systemctl restart mongod
```

---

## Health Checks

Test your deployment:

```bash
# Health check
curl http://localhost:3000/health

# Test registration
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"test123"}'

# Test search
curl "http://localhost:3000/api/search?q=test"
```

Your Bellify backend is now deployed and production-ready! 🚀
