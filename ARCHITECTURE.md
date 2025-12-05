# PR Aging Tracker - Architecture

Electron menu bar app that shows your open PRs with visual aging indicators. Uses `gh` CLI as backend.

## Why This Approach

- **No auth complexity** - `gh` CLI handles GitHub authentication
- **No API tokens to manage** - Uses your existing `gh` session
- **Cross-platform** - Electron works on Mac/Windows/Linux
- **Menu bar native** - Tray API for persistent visibility

## User Experience

```
┌──────────────────────────────────┐
│  🟢 3                            │  ← Menu bar: green dot + PR count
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

## Aging Thresholds

| Age | Color | Icon | Meaning |
|-----|-------|------|---------|
| < 24 hours | Green | 🟢 | Fresh - just opened |
| 1-3 days | Yellow | 🟡 | Normal - in review |
| 4-7 days | Orange | 🟠 | Aging - needs attention |
| > 7 days | Red | 🔴 | Stale - probably stuck |

Menu bar icon color = worst PR status (if any PR is red, icon is red)

## Components

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│                 │     │                 │     │                 │
│  Electron Tray  │────▶│  Node Backend   │────▶│  gh CLI         │
│  (Menu Bar)     │     │  (spawn)        │     │  (subprocess)   │
│                 │◀────│                 │◀────│                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

## Files

```
pr-aging-tracker/
├── main.js           # Electron main process, Tray setup
├── gh.js             # Wrapper for gh CLI commands
├── config.json       # User settings (repos, thresholds)
├── assets/
│   ├── icon-green.png
│   ├── icon-yellow.png
│   ├── icon-orange.png
│   └── icon-red.png
├── package.json
└── ARCHITECTURE.md
```

## gh CLI Commands Used

```bash
# Get your open PRs across a repo
gh pr list --author "@me" --state open -R owner/repo \
  --json number,title,url,createdAt,updatedAt,reviewDecision,isDraft

# Response:
[
  {
    "number": 42,
    "title": "Add user authentication",
    "url": "https://github.com/owner/repo/pull/42",
    "createdAt": "2025-12-03T10:00:00Z",
    "updatedAt": "2025-12-04T14:30:00Z",
    "reviewDecision": "REVIEW_REQUIRED",
    "isDraft": false
  }
]
```

## Config Format

```json
{
  "repos": [
    "mrf/beads-synced",
    "mrf/branch-cleaner",
    "some-org/some-repo"
  ],
  "refreshIntervalMinutes": 5,
  "thresholds": {
    "yellow": 1,
    "orange": 4,
    "red": 7
  }
}
```

## Data Flow

1. **On startup + interval:**
   - Read `config.json` for repo list
   - For each repo, spawn `gh pr list --author "@me" --json ...`
   - Parse JSON, calculate age from `createdAt`
   - Aggregate results, determine worst status
   - Update tray icon color
   - Build menu items

2. **On menu item click:**
   - Open PR URL in default browser via `shell.openExternal()`

3. **On refresh click:**
   - Re-run data flow immediately

## Electron APIs Used

- `Tray` - Menu bar icon
- `Menu` - Dropdown menu
- `nativeImage` - Icon loading
- `shell.openExternal()` - Open URLs in browser
- `app.setLoginItemSettings()` - (optional) Start at login

## MVP Scope (2 hours)

1. ✅ Basic Electron app with Tray icon
2. ✅ Shell out to `gh pr list` for configured repos
3. ✅ Calculate PR age, assign color
4. ✅ Menu shows PRs with age indicator
5. ✅ Click opens PR in browser
6. ✅ Hardcoded config (skip settings UI)

## Future Ideas

- [ ] Settings window for repo management
- [ ] Desktop notifications when PR gets stale
- [ ] Show review status (approved/changes requested)
- [ ] "PRs needing your review" section
- [ ] Keyboard shortcut to open menu
- [ ] Auto-start at login option
