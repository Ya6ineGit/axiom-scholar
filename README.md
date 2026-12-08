# Axiom Scholar — Verified Scientific & Academic Search Engine

Axiom Scholar is a full-stack scientific academic search engine built for transparent, source-attributed research discovery. It queries **eight official scholarly APIs** concurrently from a secure Node.js/Next.js backend, deduplicates results across databases, distinguishes peer-reviewed publications from preprints, and never fabricates bibliographic metadata.

---

## Key Features

- **Official Academic Sources Only:** Queries OpenAlex, Crossref, Europe PMC, PubMed (NCBI E-utilities), arXiv, DOAJ, Semantic Scholar, and CORE. Zero web scraping, zero blogs/forums, zero fabricated data.
- **Multi-Mode Academic Search:** Search by keywords, scientific questions, article title, author name, institution/affiliation, or exact DOI (with automatic DOI detection).
- **Cross-Database Deduplication:** Merges identical works across databases by normalized DOI, PMID, arXiv ID, and title-author-year fingerprints, preserving the richest abstract, highest citation count, and verified open-access PDF links.
- **Honest Peer-Review & Open-Access Attribution:**
  - *Verified Peer-Reviewed* only when confirmed by vetted indices (DOAJ, PubMed MEDLINE, Europe PMC MED/PMC).
  - *Preprint · Not Peer-Reviewed* explicitly flagged for arXiv, Europe PMC PPR, and preprint servers.
  - *Peer Review Unverified* when general metadata APIs do not independently attest peer review.
  - Never labels paywalled/metadata records as Open Access.
- **Interactive Filtering & Sorting:** Filter by publication year range, research field, publication type, source database, verified peer-review status, and open-access availability; sort by relevance, newest, oldest, or citation count.
- **Performance & Security:** Server-side API calls only, per-upstream timeouts, graceful fallback when any API is down, LRU TTL caching, Zod input validation, sliding-window rate limiting, XML/HTML sanitization, and strict HTTP security headers.
- **Self-Hosting Ready:** Configured for local PC hosting and global HTTPS access via Cloudflare Tunnel (`SELF_HOSTING.md`).

---

## Project Structure

```text
├── deploy/
│   └── cloudflared-config.yml.example   # Named Cloudflare Tunnel template
├── scripts/
│   ├── start-production.ps1             # Windows production build & start helper
│   └── start-tunnel.ps1                 # Windows Cloudflare Tunnel launcher
├── src/
│   ├── app/
│   │   ├── about/page.tsx               # About the Project page
│   │   ├── api/
│   │   │   ├── health/route.ts          # Server health & key-config status
│   │   │   ├── search/route.ts          # Rate-limited, validated search endpoint
│   │   │   └── suggestions/route.ts     # Debounced academic autocomplete API
│   │   ├── privacy/page.tsx             # Privacy Policy page
│   │   ├── search/page.tsx              # Search results route
│   │   ├── sources/page.tsx             # Sources & Methodology page
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx                     # Homepage & hero search
│   ├── components/
│   │   ├── FilterSidebar.tsx            # Desktop sidebar + mobile filter drawer
│   │   ├── Footer.tsx
│   │   ├── Navbar.tsx
│   │   ├── PaperCard.tsx                # Academic publication card
│   │   ├── ResultSkeleton.tsx
│   │   ├── SearchBar.tsx                # Multi-mode search bar + suggestions
│   │   ├── SearchResultsClient.tsx
│   │   └── SourceStatusBar.tsx          # Live upstream API status indicator
│   ├── lib/
│   │   ├── cache/searchCache.ts         # In-memory LRU + TTL cache
│   │   ├── search/
│   │   │   ├── aggregator.ts            # Parallel source orchestration
│   │   │   ├── deduplicator.ts          # DOI/PMID/arXiv/title deduplication
│   │   │   └── ranker.ts                # Relevance scoring, filtering, facets
│   │   ├── security/
│   │   │   ├── rateLimiter.ts           # Per-IP sliding-window limiter
│   │   │   └── validation.ts            # Zod query validation
│   │   ├── sources/                     # Real upstream academic connectors
│   │   │   ├── arxiv.ts
│   │   │   ├── core.ts
│   │   │   ├── crossref.ts
│   │   │   ├── doaj.ts
│   │   │   ├── europepmc.ts
│   │   │   ├── metadata.ts
│   │   │   ├── openalex.ts
│   │   │   ├── pubmed.ts
│   │   │   └── semanticscholar.ts
│   │   └── utils/
│   │       ├── fetchWithTimeout.ts
│   │       └── text.ts
│   └── types/academic.ts
├── tests/
│   └── search-core.test.ts              # Unit tests for deduplication, ranking, validation
├── .env.example
├── SELF_HOSTING.md
└── README.md
```

---

## Local Installation & Running

### Prerequisites
- **Node.js 20+** (tested on Node.js 24)
- **npm 10+**

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
```bash
cp .env.example .env.local
```
Out of the box, **7 of 8 sources work immediately with zero API keys** (OpenAlex, Crossref, Europe PMC, PubMed, arXiv, DOAJ, and Semantic Scholar).

Optional keys for higher reliability/rate limits and enabling **CORE**:
| Variable | Purpose | How to Obtain (Free) |
| :--- | :--- | :--- |
| `OPENALEX_EMAIL` | OpenAlex Polite Pool | Any valid contact email |
| `CROSSREF_MAILTO` | Crossref Polite Pool | Any valid contact email |
| `NCBI_API_KEY` | Increases PubMed limit from 3 to 10 req/s | [NCBI Account](https://www.ncbi.nlm.nih.gov/account/) |
| `CORE_API_KEY` | Enables CORE repository search | [CORE API Registration](https://core.ac.uk/services/api) |
| `SEMANTIC_SCHOLAR_API_KEY` | Dedicated Semantic Scholar quota | [Semantic Scholar API](https://www.semanticscholar.org/product/api) |

### 3. Run in Development Mode
```bash
npm run dev
```
Open `http://localhost:3000`.

### 4. Run in Production Mode (Self-Hosting)
```bash
npm run build
npm run start
```
The production server listens on `http://0.0.0.0:3000`. See [SELF_HOSTING.md](./SELF_HOSTING.md) for exposing it globally with HTTPS via Cloudflare Tunnel.

---

## Testing & Verification

1. **TypeScript Typecheck:**
   ```bash
   npm run typecheck
   ```
2. **Unit Tests (Deduplication, Ranking, Validation, DOI/Text Utilities):**
   ```bash
   npm test
   ```
3. **Production Build Verification:**
   ```bash
   npm run build
   ```
4. **Live API Integration Check:**
   Start the server (`npm run dev` or `npm run start`) and query:
   ```
   http://localhost:3000/api/search?q=CRISPR+Cas9&mode=all
   http://localhost:3000/api/search?q=10.1038/s41586-020-2649-2&mode=doi
   ```
   Check `sourceStatuses` in the JSON response to verify live latency, result counts, and graceful error handling.
