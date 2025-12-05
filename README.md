# PR Aging Tracker

A menu bar app that shows your open GitHub PRs with visual aging indicators. Uses the `gh` CLI for authentication - no API tokens to manage.

## Screenshot

```
┌──────────────────────────────────┐
│  🟢 3                            │  ← Menu bar: colored dot + PR count
└──────────────────────────────────┘
                │
                ▼ click
┌──────────────────────────────────┐
│  Your Open PRs                   │
│  ─────────────────────────────── │
│  🟢 Add user auth      2h  #42   │  ← Fresh (< 1 day)
│  🟡 Fix login bug      3d  #38   │  ← Aging (1-7 days)
│  🔴 Refactor API      12d  #31   │  ← Stale (> 7 days)
│  ─────────────────────────────── │
│  ↻ Refresh          ⚙ Settings   │
└──────────────────────────────────┘
```

## Aging Colors

| Age | Color | Meaning |
|-----|-------|---------|
| < 24 hours | 🟢 Green | Fresh - just opened |
| 1-3 days | 🟡 Yellow | Normal - in review |
| 4-7 days | 🟠 Orange | Aging - needs attention |
| > 7 days | 🔴 Red | Stale - probably stuck |

The menu bar icon shows the worst status across all your PRs.

## Requirements

- Node.js 18+
- [GitHub CLI](https://cli.github.com/) (`gh`) installed and authenticated

## Installation

```bash
git clone https://github.com/mrf/pr-aging-tracker.git
cd pr-aging-tracker
npm install
cp config.example.json config.json
```

Edit `config.json` with your repositories:

```json
{
  "repos": [
    "owner/repo-name",
    "your-org/another-repo"
  ],
  "refreshIntervalMinutes": 5,
  "thresholds": {
    "yellow": 1,
    "orange": 4,
    "red": 7
  }
}
```

## Usage

```bash
npm start
```

Click the menu bar icon to see your PRs. Click any PR to open it in your browser.

## Development

```bash
npm run dev  # Run with logging enabled
```

## License

MIT
