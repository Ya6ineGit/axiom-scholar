# Self-Hosting & Public Access Guide (Cloudflare Tunnel)

This guide explains how to host **Axiom Scholar** directly from your own personal computer and make it publicly accessible worldwide over **HTTPS**, without configuring router port forwarding or exposing your home IP address.

---

## 1. Security Rules Before Going Public

- **Never expose the development server (`npm run dev`) publicly.** Always run the compiled production build (`npm run build` + `npm run start`).
- **Keep `.env` / `.env.local` private.** API credentials are read strictly on the server and never sent to browsers.
- **Do not open inbound router ports.** Cloudflare Tunnel establishes an *outbound-only* encrypted connection from your PC to Cloudflare's edge network, so your home router firewall stays closed.
- **Listen safely:** `npm run start` binds Next.js to `0.0.0.0:3000` (all local interfaces, so both LAN testing and `cloudflared` on `127.0.0.1:3000` work). Do not expose port `3000` in your router NAT/port-forwarding table.

---

## 2. Step 1: Prepare the Production Build

1. Copy `.env.example` to `.env.local`:
   ```powershell
   Copy-Item .env.example .env.local
   ```
2. Edit `.env.local` with any optional academic API keys (see `README.md`) and set:
   ```env
   PORT=3000
   HOSTNAME=0.0.0.0
   NEXT_PUBLIC_SITE_URL=https://scholar.yourdomain.com
   ```
3. Build and start the production server:
   ```powershell
   npm run build
   npm run start
   ```
   Or run the helper script:
   ```powershell
   .\scripts\start-production.ps1
   ```
4. Verify locally at `http://localhost:3000/api/health`. You should see `{"status":"ok",...}`.

---

## 3. Step 2: Install Cloudflare Tunnel (`cloudflared`)

On Windows (PowerShell):
```powershell
winget install --id Cloudflare.cloudflared
```
Verify installation:
```powershell
cloudflared --version
```
*(On macOS: `brew install cloudflared`. On Ubuntu/Debian: install from Cloudflare's official APT repository.)*

---

## 4. Option A: Instant Public HTTPS URL (No Domain Required)

If you want a quick public URL for a live class demo without owning a custom domain:

1. Ensure the production server is running (`npm run start`).
2. In a second terminal, run:
   ```powershell
   cloudflared tunnel --url http://127.0.0.1:3000
   ```
   Or:
   ```powershell
   .\scripts\start-tunnel.ps1
   ```
3. `cloudflared` will output a temporary public HTTPS URL such as:
   `https://random-words-here.trycloudflare.com`
4. Anyone in the world can open that URL over HTTPS. When you stop the command, the temporary URL expires.

---

## 5. Option B: Permanent Custom Domain with HTTPS (Recommended)

If you own a domain managed on Cloudflare DNS (free Cloudflare plan works):

1. **Authenticate `cloudflared`:**
   ```powershell
   cloudflared tunnel login
   ```
   Select your domain in the browser window that opens.

2. **Create a named tunnel:**
   ```powershell
   cloudflared tunnel create axiom-scholar
   ```
   Note the `<TUNNEL_UUID>` printed in the terminal.

3. **Create the tunnel configuration:**
   Copy `deploy/cloudflared-config.yml.example` to `C:\Users\<YOUR_USER>\.cloudflared\config.yml` and replace `<TUNNEL_UUID>`, `<YOUR_USER>`, and `<YOUR_DOMAIN>`:
   ```yaml
   tunnel: <TUNNEL_UUID>
   credentials-file: C:\Users\<YOUR_USER>\.cloudflared\<TUNNEL_UUID>.json

   ingress:
     - hostname: scholar.yourdomain.com
       service: http://127.0.0.1:3000
       originRequest:
         connectTimeout: 10s
         httpHostHeader: scholar.yourdomain.com
     - service: http_status:404
   ```

4. **Bind your DNS record automatically:**
   ```powershell
   cloudflared tunnel route dns axiom-scholar scholar.yourdomain.com
   ```

5. **Run the tunnel:**
   ```powershell
   cloudflared tunnel run axiom-scholar
   ```
   Your site is now publicly reachable at `https://scholar.yourdomain.com` with automatic TLS/HTTPS certificates managed by Cloudflare!

---

## 6. Keeping the Server & Tunnel Running Continuously

### Keep Windows From Sleeping
In **Windows Settings → System → Power & battery → Screen and sleep**, set **"When plugged in, put my device to sleep after"** to **Never**. If your PC sleeps, the website goes offline immediately.

### Auto-Restart the Node.js App with PM2
Install PM2 globally:
```powershell
npm install -g pm2
pm2 start npm --name "axiom-scholar" -- run start
pm2 save
```
*(Or use Windows Task Scheduler to launch `scripts\start-production.ps1` at system startup.)*

### Run `cloudflared` as a Background Windows Service
Once your `C:\Users\<YOUR_USER>\.cloudflared\config.yml` is tested and working, install it as a persistent Windows service (in an Administrator PowerShell):
```powershell
cloudflared service install
Start-Service cloudflared
```

---

## 7. Limitations of Hosting From a Personal Computer

When presenting or operating a self-hosted PC deployment, be aware of these real-world constraints:

1. **Electricity & Power Outages:** If your PC loses power or shuts down, the site becomes unreachable until rebooted. A small UPS (uninterruptible power supply) helps survive brief outages.
2. **Home Internet Reliability & Upload Bandwidth:** Residential ISP connections have asymmetric speeds—your *upload* bandwidth limits how fast search JSON and assets reach external users.
3. **Computer Uptime & Sleep:** OS updates, automatic restarts, or laptop lid-closure sleep modes will interrupt availability.
4. **Hardware & Thermal Limits:** Running an always-on server on a laptop requires adequate ventilation and plugged-in AC power.
5. **Upstream Academic API Quotas:** Even with local caching (`SEARCH_CACHE_TTL_SECONDS=900`) and per-IP rate limiting (`RATE_LIMIT_MAX_PER_MIN=30`), heavy concurrent traffic from many public users can hit free-tier upstream rate limits unless optional API keys (`NCBI_API_KEY`, `CORE_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY`) are configured.
