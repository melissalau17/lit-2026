# Session 20 — Expressions & Directives

Three independent Angular applications using the same Tradebook visual design.

| Exercise | Project folder | Development URL |
| --- | --- | --- |
| 20.1 — Portfolio Dashboard Component | `20.1/` | http://localhost:4201 |
| 20.2 — Stock Watchlist Component | `20.2/` | http://localhost:4202 |
| 20.3 — Trading Order Form | `20.3/` | http://localhost:4203 |

Each contains its own `package.json`, `package-lock.json`, `angular.json`,
source code, README, unit tests and Playwright tests. Run commands from the
individual exercise folder, not directly from `session-20/`.

## Run individually

```bash
cd ~/lit-2026/session-20/20.1
npm ci --include=dev
npm start
```

For Exercise 20.2 or 20.3, change the directory to the desired folder and
repeat the commands. The different ports allow simultaneous local development
servers if desired. Install dependencies once per project. The projects share
the same pinned Angular versions but do not import each other's source files.

Use Node.js 24.15.0 or a newer 24.x release. See the package manifests for other
compatible Node versions. Playwright browser installation is generally shared
and only needs to be run if Chromium is missing.

## Test each project

From the exercise directory:

```bash
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

Test servers automatically use 4301, 4302, and 4303 respectively.
See `verification.txt` for the recorded test results.

## Notes

- The portfolio displays Buy/Sell selection feedback locally rather than
  navigating to Exercise 20.3.
- The watchlist includes Close/Open controls to demonstrate standalone
  lifecycle cleanup and fresh initialization.
- The order form has its own market open/close control. Traditional and modern
  template modes continue to work in both the watchlist and order form.
- All order actions and market data are simulations. No real transactions are sent.
- Replace the earlier combined Session 20 project only after backing up any
  local changes you wish to keep; do not mix the old root app with these projects.

## GitHub submission

From your course repository root:

```bash
cd ~/lit-2026
git status
git add session-20/
git --no-pager diff --cached --stat
git diff --cached --check
git commit -m "Separate Session 20 exercises into independent Angular projects"
git push
```

Check staged files first. Dependencies, Angular cache, compiled output and
generated test results are ignored by the individual projects.
