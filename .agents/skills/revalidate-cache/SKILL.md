---
name: revalidate-cache
description: Use when Notion content or configuration is updated and website cache needs to be revalidated or cleared on Vercel without a full site rebuild
---

# NotionNext / Vercel Cache Revalidation

## Overview

Avoid running full `vercel deploy --prod` builds when updating Notion content or configurations. Use Vercel ISR (Incremental Static Regeneration) On-Demand Revalidation via API to instantly clear and revalidate pages.

## Token Setup (One-Time Prerequisites)

Retrieve or generate the revalidation token:

```bash
# Read existing token (if already configured):
TOKEN=$(cat /tmp/revalidation_token.txt)

# If token is lost or missing, generate new token and update Vercel:
NEW_TOKEN=$(openssl rand -hex 32)
echo "$NEW_TOKEN" > /tmp/revalidation_token.txt

# Push token to Vercel production environment:
vercel env add REVALIDATION_TOKEN production <<< "$NEW_TOKEN"

# Force one initial production deploy so env takes effect:
vercel deploy --prod --force --yes
```

---

## Revalidation Scenarios

### 1. Full Site Revalidation (`all: true`) - Most Common
Use after changing global Notion configurations (e.g. `GREETING_WORDS`, `KEYWORDS`, `LINK`).

```bash
TOKEN=$(cat /tmp/revalidation_token.txt)
curl -s -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"all":true}' \
  "https://www.jichang.world/api/revalidate"
```

### 2. Single Page Revalidation (`path`)
Use when a specific article, tutorial, or pagination page is updated.

```bash
TOKEN=$(cat /tmp/revalidation_token.txt)
curl -s -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"path":"/page/2"}' \
  "https://www.jichang.world/api/revalidate"
```

### 3. Batch Multiple Paths (`paths`)
Use when multiple specific pages are updated simultaneously.

```bash
TOKEN=$(cat /tmp/revalidation_token.txt)
curl -s -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"paths":["/","/page/2","/article/tuijie"]}' \
  "https://www.jichang.world/api/revalidate"
```

### 4. Consume Webhook Dirty Queue (`dirty: true`)
Use when multiple Notion edits occurred and webhook missed updates.

```bash
TOKEN=$(cat /tmp/revalidation_token.txt)
curl -s -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"dirty":true}' \
  "https://www.jichang.world/api/revalidate"
```

---

## Verification

Check the HTTP response headers to confirm cache freshness:

```bash
curl -sI "https://www.jichang.world/article/tuijie" | grep -E "age|HTTP"
```

- `age: 0` -> Freshly regenerated.
- `age: 300+` -> Cache was generated 5+ minutes ago.

---

## Useful Shell Alias

Add to `~/.bashrc` for quick terminal execution:

```bash
echo 'alias jcrv="curl -s -X POST -H \"Authorization: Bearer \$(cat /tmp/revalidation_token.txt)\" -H \"Content-Type: application/json\" -d \"{\\\"all\\\":true}\" https://www.jichang.world/api/revalidate"' >> ~/.bashrc
source ~/.bashrc
```

Usage:
- `jcrv` (Revalidate all pages)
- `jcrv -d '{"path":"/page/2"}'` (Revalidate single path)
