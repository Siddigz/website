---
title: Alternative Signals
oneLiner: A backtesting pipeline testing whether 7 free data signals predict company results and stock returns.
category: ai-data
stack: [Python, BERT, SEC EDGAR, Google Trends]
date: 2026-11
links:
  repo: https://github.com/Siddigz/alternative-signals
featured: 2
result: Tested 7 signals across 40 companies, 261,000+ reviews and 3.0 million insider trades. One held up.
cover: ../../assets/projects/alternative-signals/cover.png
coverAlt: Bar chart of how well seven free signals predict sales surprises and stock returns across 40 companies. Google search has the longest bar.
coverFit: contain
reports:
  lead: The full results, with charts you can hover and zoom.
  items:
    - title: Seven signals, 40 companies
      summary: Google search interest is the one signal that holds up.
      href: /projects/alternative-signals/reports/signals
    - title: Copying Congress
      summary: Copying House members’ trades did no better than luck would explain.
      href: /projects/alternative-signals/reports/congress
    - title: Sector rotation
      summary: Industry momentum worked from 1990, but it has faded.
      href: /projects/alternative-signals/reports/sectors
gallery:
  - src: ../../assets/projects/alternative-signals/copying-congress.png
    alt: Line chart of the growth of one dollar from copying trades by members of Congress, tracking the market indexes closely.
  - src: ../../assets/projects/alternative-signals/sector-rotation.png
    alt: Line chart of the growth of one dollar across 12 industries since 1930, with a momentum rotation strategy above the equal-weight line.
---

## Problem

A published study claims the tone of online product reviews predicts earnings surprises. I wanted to know whether that, or any other free data source, actually holds up.

## What I built

A Python backtesting pipeline that tests seven signals across 40 companies: 261,000+ Amazon reviews scored by a local BERT model, Wikipedia and Google search interest, filing wording, 3.0 million insider trades from SEC filings, and short interest. Every result is corrected for multiple testing and checked out of sample.

## Result

Google search interest is the one signal that holds up. Review tone, the idea the project started from, predicts nothing.
