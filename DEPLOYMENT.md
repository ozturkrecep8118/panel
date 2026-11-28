# Production Deployment Guide

This guide explains the basic production deployment flow for the CORK Admin Panel project.

## 1) Prepare the server

1. Install Node.js 18+ and npm.
2. Install PM2 globally:
   npm install -g pm2
3. Install Nginx or configure Apache/cPanel for hosting the app.
4. Install MySQL and create the production database:
   CREATE DATABASE cork_admin;
5. Import the schema and seed data:
   cd server
   npm install
   npm run db:init

## 2) Configure environment files

Create the production environment variables before deployment:

- server/.env.production
- client/.env.production

Example values:

- DB_HOST=localhost
- DB_PORT=3306
- DB_NAME=cork_admin
- DB_USER=root
- DB_PASSWORD=StrongPassword!
- JWT_SECRET=very-long-random-secret
- CLIENT_URL=https://your-domain.com

Frontend:

- VITE_API_URL=https://api.your-domain.com/api

## 3) Install project dependencies

On the server:

cd /path/to/project
npm install --prefix server
npm install --prefix client

## 4) Build the frontend

cd /path/to/project/client
cp .env.production .env
npm install
npm run build

The production output will be created in:

- client/dist

## 5) Run the backend with PM2

From the project root:

cp server/.env.production server/.env
pm2 start ecosystem.config.js --env production

Check status:

pm2 list
pm2 logs cork-admin-api

## 6) Configure reverse proxy (Nginx)

Use the provided sample config:

- nginx.conf.example

Example setup:

1. Copy the example to `/etc/nginx/sites-available/your-domain`
2. Replace `your-domain.com` with your real domain
3. Enable the site and reload Nginx:
   sudo ln -s /etc/nginx/sites-available/your-domain /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx

## 7) SSL / HTTPS setup

Use Let’s Encrypt:

sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

This will automatically configure HTTPS and redirect HTTP to HTTPS.

## 8) Final checks

- Verify the frontend loads at `https://your-domain.com`
- Verify the backend API responds at `https://your-domain.com/api/health`
- Verify JWT login works and admin routes are accessible
- Confirm uploads and MySQL connections are functioning

## 9) Optional cPanel deployment

Use the sample file:

- .htaccess.example

For cPanel, you usually configure:
- frontend static files in the public root
- Node.js app behind a reverse proxy or dedicated application node
- domain/subdomain routing to the API service

## 10) Useful commands

pm2 restart cork-admin-api
pm2 stop cork-admin-api
pm2 delete cork-admin-api
pm2 logs cork-admin-api

## Notes

- Never commit real production secrets into Git
- Keep `.env` and `.env.production` private and server-only
- Use strong passwords and a long random JWT secret
- Back up the MySQL database regularly
