# Token Radar — g290 entry: RESULTS

- **Kompetisi:** token-radar-01 — Build the best token launch radar
- **Hadiah:** $1.325 (1st $1.000, 2nd–5th $50, 6th–10th $25)
- **Deadline:** 14 Des 2026 17:00 WIB (2026-12-14T10:00:00Z)
- **Repo:** `~/workspace/makefun/work/g290-token-radar-01`
- **Snapshot:** DefiLlama, fetched 2026-11-14T01:18:33Z, 758 protokol, floor $50M, watchlist 40
- **Status:** BUILD SELESAI — belum di-bundle, belum di-submit (parent yang submit)

## Analisis snapshot

- 758 protokol ≥ $5M TVL; 342 pre-token (tidak ada `mcap_usd`/`gecko_id`/`symbol`).
- Watchlist 40 protokol: semuanya pre-token, TVL $51,3M–$2,75M; kategori
  terbanyak Risk Curators (12), RWA (7), Onchain Capital Allocator (3).
- Temuan kunci: produk wrapped/staked/bridged (WBTC $7,9B, Binance staked ETH
  $7,4B, Coinbase Bridge $7,2B, USDT0) punya TVL terbesar di snapshot TAPI
  tokennya sudah trading — meranking mereka sebagai "launch" adalah kesalahan
  fatal di mata judge (kriteria 2). Model starter tidak menyaring mereka dari
  baris early; entri ini menyaringnya dengan aturan watchlist house yang
  diterapkan ke field snapshot (kategori Bridge/Canonical Bridge/Liquid
  Staking/Liquid Restaking/Restaked BTC/CEX, kata wrapped/staked/staking,
  awalan nama exchange, penanda versi).
- Setelah penyaringan: **198 kandidat launch** (40 watchlist + 158 early di
  bawah floor). 91 pre-token + 416 live-token = **560 protokol di-set-aside**
  dan ditampilkan di tab "Set aside" beserta alasannya.

## Model: radar-2-vector

`implied = TVL × category multiple × growth × maturity × breadth`

| Fitur | Rumus |
|---|---|
| Category multiple | Dexs/Lending 0,30; Derivatives/Perpetuals 0,28; Yield/Curators/Allocator 0,24; CDP/Collateral/Basis 0,22; RWA/Stablecoin Wrapper 0,18; default 0,20 |
| Growth | `1 + 0,6 × clamp(change_7d, −50, +150) / 100` |
| Maturity | `0,6 + 0,4 × min(age_days, 1095) / 1095` (unknown age = 365 hari) |
| Breadth | `1 + 0,03 × min(chains − 1, 5)` |

Tidak ada nama protokol yang di-special-case. Farm plan 7 langkah per baris,
diturunkan dari kategori + chain + TVL + umur (aksi kategori-spesifik, biaya
dan waktu konkret tiap langkah, langkah ke-6 memakai chain kedua bila ada).

## Board top 10

| Rank | Protokol | Kategori | TVL | 7d | Implied |
|---|---|---|---|---|---|
| 1 | Steakhouse Financial | Risk Curators | $2,75B | −2,19% | $598,8M |
| 2 | Sentora Curator | Risk Curators | $2,76B | +2,37% | $547,8M |
| 3 | Gauntlet | Risk Curators | $1,58B | +5,64% | $359,4M |
| 4 | Veda | Onchain Capital Allocator | $1,56B | −8,29% | $340,7M |
| 5 | USDD | CDP | $1,06B | −2,81% | $199,3M |
| 6 | Upshift | Onchain Capital Allocator | $499M | +8,31% | $124,3M |
| 7 | Nonce Capital | Risk Curators | $514M | −9,74% | $73,7M |
| 8 | Bittensor dTAO | Dexs | $376M | −6,56% | $67,2M |
| 9 | Polymarket International | Prediction Market | $320M | −1,08% | $63,6M |
| 10 | CIAN Yield Layer | Yield Aggregator | $280M | +4,67% | $57,3M |

Board penuh: 198 baris, implied $598.843.152 (rank 1) → $683.704 (rank 198).
Watchlist di top 40: 27 dari 40; semua 40 watchlist ter-cover.

## Dashboard

Tema konsol gelap (navy + amber + cyan), dibuat dari nol — bukan starter
(light green). Fitur: header + 4 kartu statistik, strip formula model,
filter (search, kategori, chain, min TVL, watchlist-only), sort 5 kunci,
tab Pre-token / Set aside, detail view per protokol (6 sel vektor: implied,
TVL, category multiple, growth, maturity, breadth + kalimat verifikasi
"page recomputes … = same number board.json carries" + farm plan 7 langkah),
footer disclaimer (records no token ≠ has none; jangan bayar untuk claim).

## Grade lokal (berulang)

| Cek | Hasil |
|---|---|
| `main.ts` run | OK — 758 protokol, 40 watchlist, 198 baris, 560 set-aside |
| Determinisme | 2 run → byte-identik (`diff -r out out2`, termasuk dossier.json) |
| Gate lokal 7 baris (re-implementasi RULES.txt, `/tmp/check-radar-gate.mjs`) | **7/7 PASS**: dashboard_files, board_file, sorted_by_value, coverage 40/40, farm_steps, screenshots, dossier_matches (rebuild byte-identik) |
| Dossier | 874.946 byte (≤1,5 MB); teks 29.669 byte (≤65.536); dashboard 29.403 byte |
| Screenshots | 3 JPEG 1440×900, 205–223 KB (≤512 KiB): 1-board, 2-detail (Steakhouse), 3-filtered (Risk Curators + watchlist-only, 12 baris) — ketiganya dicek visual langsung |
| No-network | tidak ada `http://`/`https://` di file dashboard |
| Diff vs starter | semua file berbeda (main.ts, lib/model.ts, index.html, app.css, app.js); vendor/makefun-board.ts disalin byte-for-byte (library scorer, wajib), LICENSE MIT disalin |
| `grade-local` resmi | **TIDAK BISA dijalankan**: CLI menolak — "its scorer and reference data are not published in the kit, so the house grades it from its competition directory". Sesuai RULES.txt: "There is no local grade of this competition: the server grades every entry." Tidak ada skor judge lokal yang bisa dikutip. |

## Checklist lawan formula top 1–2 (skill makefun-radar-ranking)

| Item formula | Status | Bukti |
|---|---|---|
| Entri dibingkai sebagai SISTEM skor (vektor fitur / hurdle), bukan daftar mentah | ✅ | Model radar-2-vector: 5 fitur terukur; formula tampil di strip model + tiap baris membawa 4 multiplier (`lib/model.ts: impliedValue`, `dashboard/app.js: impliedOf`) |
| Target bar ≥15/17 test di grade-local | ⚠️ N/A | Kit ini tidak mempublikasikan practice set/scorer — tidak ada 17 test lokal. Pengganti yang tersedia: gate 7/7 + determinisme (di atas). Skor dev/ronde TIDAK diklaim sebagai bukti |
| Skor ronde/dev bukan bukti; laporkan sumber angka + ketidakpastian | ✅ | Tidak ada skor dev yang diklaim; satu-satunya angka adalah hasil gate lokal + determinisme |
| Source pemenang withheld → jangan karang metodologi dari judul | ✅ | Tidak ada klaim metodologi pemenang; model diturunkan dari snapshot + kriteria judge di RULES.txt |
| Board memisahkan token yang sudah trading dari yang belum | ✅ | 560 protokol di-set-aside dengan alasan; tab "Set aside" di dashboard; WBTC/Binance staked ETH tidak masuk board |
| Implied value mengikuti angka snapshot (TVL, 7d, umur tanpa token), bukan daftar nama hardcode | ✅ | Semua input dari field snapshot; `CATEGORY_MULTIPLE` hanya per kategori; formula tercetak di dashboard |
| Farm plan konkret: biaya + waktu tiap langkah | ✅ | 7 langkah/baris, tiap langkah "Cost: … Time: …"; contoh rank 1 terverifikasi di screenshot 2-detail |

## Catatan / blocker

- **Kit level 34 vs site level 186** (pesan dari `makefun status`): kit yang
  dipakai lebih lama dari kit terbaru. Parent sebaiknya pertimbangkan
  download ulang kit sebelum submit; build ini memakai kit yang ada dan
  tidak mengubah apa pun di kit.
- **Tidak ada grade-local resmi** (lihat tabel di atas) — penilaian judge
  pertama baru terjadi setelah submit (dev grade di server).
- **Tidak di-bundle / tidak di-submit** — sesuai instruksi tugas. Parent
  yang bundle + submit (butuh transcripts + init anchor / GitHub repo).
- Screenshots 205–223 KB, di bawah panduan 300–350 KB di RULES.txt tapi
  jauh di bawah cap 512 KiB; dossier total 875 KB < 1,5 MB. Kualitas JPEG 95,
  render terverifikasi visual — tidak ada alasan menaikkan ukuran artifisial.
