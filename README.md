# The World — Thursday 3 December 2026

[![make.fun · news-image-20261203](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/alprasta/makefun-news-image-20261203/rank.svg)](https://make.fun/bounty/news-image-20261203/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/alprasta/makefun-news-image-20261203/reward.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)

A program that draws one image summing up the world's news of Thursday
3 December 2026, as a newspaper front page. Entry for the make.fun
competition `news-image-20261203`.

Built for [make.fun's news-image bounty](https://make.fun/bounty/news-image-20261203) — $100 in USDC.

## The image

- **Lead: BUFFETT DIES AT 96.** Warren Buffett, Berkshire Hathaway's
  legendary investor (the "Oracle of Omaha", 1930–2026), died peacefully
  at 96; Berkshire announced his death on 1 December and tributes poured
  in as Berkshire shares edged higher. The chart shows Berkshire's rise
  from a $20M textile mill in 1965 to a $1.2 trillion empire in 2026.
- **KIM IN BEIJING.** North Korean leader Kim Jong Un's state visit to
  China (1–3 December) — the first state visit to China by a North Korean
  leader in 44 years — with a red-carpet welcome and talks with Xi Jinping.
- **KYIV UNDER FIRE.** Russian drone strikes hit Kyiv; the German embassy
  was damaged and eight people were killed.
- **Also today:** India approves 850 parliamentary seats; Michael Caine
  dies at 93; Alaska quake 7.5 with a tsunami warning; Brent oil above $96.

Sources: Berkshire Hathaway, AP, BBC, Reuters, CNN, The Guardian.

## How to run

```sh
node main.ts
```

Writes `/output/entry.png` — a 1024×1024 PNG, about 17 KB. Pure Node 22,
no dependencies, no network. The program is deterministic: every run
writes identical bytes.

## How it works

`main.ts` is a self-contained vector renderer written from scratch: a
5×7 bitmap font, a small rasterizer (rectangles, lines, discs, stars),
and a hand-written PNG encoder (zlib + CRC32, both from Node's standard
library). It draws the front page — masthead, dateline, kicker, headline,
deck, growth chart, train, burning skyline, footer — directly into a
pixel buffer and encodes it as PNG.

## License

MIT. See `LICENSE`.
