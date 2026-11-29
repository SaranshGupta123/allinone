# Cloudflare Deployment, Security & Tunnel Guide — BattamizDill

This website is natively configured for **Cloudflare Pages**, **Cloudflare Functions**, **Cloudflare Turnstile**, and **Cloudflare Tunnel** (to securely connect your live VPS Discord Bot Dashboard API with zero exposed VPS ports).

---

## 1. Deploy the Website to Cloudflare Pages

### Option A — Connect GitHub Repo (Recommended Auto-Deploy)
1. Push `multiwebsite - Copy` to your GitHub repository.
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select your repo.
3. Set build settings:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Add environment variables in **Pages → Settings → Environment variables**:
   - `VITE_DISCORD_CLIENT_ID` = `861115606253043712`
   - `VITE_BOT_API_URL` = `https://api.yourdomain.com` *(from Step 3 below)*
   - `VITE_CLOUDFLARE_TURNSTILE_SITE_KEY` = *(optional, from Step 2 below)*
   - `TURNSTILE_SECRET_KEY` = *(optional secret for `/api/collaborate` server verification)*
5. Under **Custom domains**, add your domain (e.g. `battamizdill.com` and `www.battamizdill.com`) — Cloudflare provisions SSL/TLS automatically.

### Option B — Direct CLI Deploy with Wrangler
```bash
npm run build
npx wrangler pages deploy dist --project-name=battamizdill
```

---

## 2. Recommended Cloudflare Security Settings (Free Tier)
In **Cloudflare Dashboard → Your Domain**:
- **SSL/TLS → Overview:** Set encryption mode to **Full (strict)**.
- **SSL/TLS → Edge Certificates:** Enable **Always Use HTTPS**, **Automatic HTTPS Rewrites**, and **Minimum TLS Version: 1.2**.
- **Security → Bots:** Enable **Bot Fight Mode**.
- **Security → Turnstile:** Create a free widget for your domain, then copy the Site Key into `VITE_CLOUDFLARE_TURNSTILE_SITE_KEY` and Secret Key into `TURNSTILE_SECRET_KEY` (the Contact & Collaborate forms automatically activate Turnstile!).
- **Speed → Optimization:** Enable **Auto Minify** / **Brotli** and **HTTP/3 (with QUIC)**.
- *(Optional)* **Workers & Pages → KV:** Create a KV namespace and bind it as `VISITOR_KV` in your Pages project settings for globally synced edge visitor counts.

---

## 3. Connect Your Ubuntu VPS Bot Dashboard API via Cloudflare Tunnel (Zero Open Ports)
On your Ubuntu VPS (where `antinuke.js` runs on port `3001`):

```bash
# Install cloudflared
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null
echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared $(lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt-get update && sudo apt-get install -y cloudflared

# Authenticate & create a named tunnel
cloudflared tunnel login
cloudflared tunnel create battamiz-bot-api
cloudflared tunnel route dns battamiz-bot-api api.yourdomain.com

# Run as a background service pointing to antinuke.js (:3001)
cloudflared tunnel run --url http://127.0.0.1:3001 battamiz-bot-api
```

Then set these in your VPS `/root/Bot/.env`:
```env
ALLOWED_ORIGIN=https://yourdomain.com,https://www.yourdomain.com
```
And add `https://yourdomain.com/` to **Discord Developer Portal → OAuth2 → Redirects** for App `861115606253043712`.
