# Patchy

Patchy is a Discord bot that delivers curated Valorant patch notes straight to your server, plus the landing page at [patchyonline.xyz](https://patchyonline.xyz).

This is a monorepo:

| Folder | What it is |
|---|---|
| [`bot/`](bot/) | The Discord bot (Python, discord.py, Selenium scraper) |
| [`frontend/`](frontend/) | The landing page (React, Vite, TypeScript, Tailwind) |
| `docker-compose.yml` | Runs the bot and its Cloudflare tunnel in production |
| `.github/workflows/` | CI/CD: checks, automatic deploys, and an SSH connectivity test |

## Using the bot

The command prefix is `!`.

| Command | Who | What it does |
|---|---|---|
| `!setchannel valorant` | Admins | Posts future Valorant patch notes in the current channel |
| `!clearchannel valorant` | Admins | Stops posting them |
| `!getchannel valorant` | Anyone | Shows which channel is configured |
| `!patchnotes [url]` | Anyone | Fetches the latest patch notes, or a specific article |
| `!hello` | Anyone | Checks that the bot is alive |

Once a channel is set, the bot checks for new articles every 15 minutes on Tuesdays from 8 AM to noon Eastern, and once a day at 8 AM Eastern otherwise.

## How it's deployed

```
browser ──HTTPS──▶ Cloudflare ◀──outbound── cloudflared ──▶ bot:8080  (/stats)
                                             └── both run in Docker Compose on one Oracle VM
```

- The bot and a `cloudflared` tunnel run as two containers from `docker-compose.yml`.
- `api.patchyonline.xyz` is routed to the bot through a Cloudflare Tunnel, so the VM opens **no inbound web ports** and only SSH is reachable from the internet.
- The bot's `/stats` endpoint (server and member counts) is what the landing page reads.
- State lives in the Docker volume `bot-data`, mounted at `/data`, holding `channel_config.json` and `last_article.json`. It survives rebuilds and redeploys.
- The frontend is built and hosted by Cloudflare Pages from this repo (root directory `frontend`, build `npm run build`, output `dist`).

### Automatic deploys

Pushing to `main` changes under `bot/` or to `docker-compose.yml` runs `.github/workflows/deploy.yml`:

1. **check**: compile check, build the Docker image, import smoke test, and confirm Chromium and chromedriver are present. Pull requests run this job only.
2. **deploy** (only after `check` passes): SSH to the VM, reset to `origin/main`, run `docker compose up -d --build`, then poll `/stats` as a health check. If the new version is unhealthy, it **rolls back to the previous commit** and the run is marked failed.

`test-ssh.yml` is a manual job that checks GitHub can reach the VM.

## Local development

**Bot**

```sh
cd bot
cp .env.example .env        # then fill it in
pip install -r requirements.txt
python bot.py
```

The scraper drives headless Chromium. In Docker it uses `/usr/bin/chromium` and `/usr/bin/chromedriver`; locally it falls back to Selenium's own driver lookup, so you need Chrome installed.

**Frontend**

```sh
cd frontend
npm install
npm run dev
```

Set `VITE_VM_URL` (for example in `frontend/.env.local`) to the stats API base URL, such as `https://api.patchyonline.xyz`. Note that `VITE_` values are baked in at build time, so changing one requires a rebuild.

## Setting up a new server

1. Install Docker Engine and the Compose plugin (Docker's official apt repository).
2. `git clone https://github.com/AustinFWK/Patchy.git ~/Patchy`. Keep the folder name `Patchy`, because Compose derives the volume name (`patchy_bot-data`) from it.
3. Create the environment files that `docker-compose.yml` references (see `bot/.env.example`).
4. In Cloudflare Zero Trust, create a tunnel and add a public hostname `api.patchyonline.xyz` pointing at `http://bot:8080`.
5. `docker compose up -d`.
6. To carry over existing state, copy `channel_config.json` and `last_article.json` into the volume before first start (`docker compose create`, then `docker compose cp <file> bot:/data/`).

Useful commands on the server:

```sh
docker compose ps
docker compose logs -f bot
docker compose up -d --build   # what the deploy does
```

## Things to know

- **The scraper depends on Valorant's page structure.** The selectors live in `bot/config/config.py`. If the news site changes its markup, scraping will break and the selectors need updating.
- `bot/valorant/test_scraper.py` is a manual script that hits the live site, not an automated test.
- Design notes for a planned admin dashboard are in `bot/docs/`.
