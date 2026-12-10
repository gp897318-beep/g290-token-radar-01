# Token Radar — g290 entry for token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/gp897318-beep/g290-token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/gp897318-beep/g290-token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar: every protocol that records no token, ranked by what its
token would be worth if the protocol's record stayed as it is — and what a
reader should do to farm each one.

## Model (radar-2-vector)

`implied = TVL × category multiple × growth × maturity × breadth`

- **Category multiple** — what a launch is worth per dollar of TVL, by line of
  business (Dexs/Lending 0.30, Derivatives 0.28, Yield/Curators 0.24, CDP 0.22,
  RWA 0.18, default 0.20). No protocol name is special-cased.
- **Growth** — `1 + 0.6 × clamp(change_7d, −50, +150) / 100`.
- **Maturity** — `0.6 + 0.4 × min(age_days, 1095) / 1095`; age is the time since
  DefiLlama first listed the protocol, the record of how long it has run with
  no token (unknown age counts as 365 days).
- **Breadth** — `1 + 0.03 × min(chains − 1, 5)`.

Wrapped, staked and bridged products of tokens that already trade are set
aside, not ranked as launches of their own (the house watchlist rule, applied
to the snapshot's own fields). The board covers all 40 watchlist protocols
plus every other launch candidate in the snapshot — 198 rows in total.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Node 22, standard library only. Writes `board.json`, `data.js`,
`dashboard/`, `screenshots/` and `dossier.json` to the output directory.

## License

MIT — see [LICENSE](LICENSE).
