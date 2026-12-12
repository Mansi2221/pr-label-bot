# PR Label Bot

[![GitHub Marketplace](https://img.shields.io/badge/Marketplace-PR%20Label%20Bot-blue?style=flat-square&logo=github)](https://github.com/marketplace/actions/pr-label-bot)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

A GitHub Action that automatically labels pull requests based on which files changed. No configuration needed — sensible defaults for docs, tests, CI, dependencies, Docker, and more.

## Quick Start

```yaml
# .github/workflows/label.yml
name: Label PRs

on:
  pull_request:
    types: [opened, synchronize]

permissions:
  pull-requests: write

jobs:
  label:
    runs-on: ubuntu-latest
    steps:
      - uses: Mansi2221/pr-label-bot@v1
```

That's it. PRs get labeled automatically based on changed files.

## Default Labels

| File Pattern | Label |
|-------------|-------|
| `docs/**`, `*.md` | `documentation` |
| `tests/**`, `*.test.*`, `*.spec.*` | `testing` |
| `.github/**` | `ci` |
| `src/**`, `lib/**` | `source` |
| `package.json`, `requirements*.txt`, lock files | `dependencies` |
| `Dockerfile*`, `docker-compose*` | `docker` |
| `*.css`, `*.scss` | `styles` |
| `*.ts`, `*.tsx` | `typescript` |
| `*.py` | `python` |

## Custom Rules

Create `.github/pr-labels.json`:

```json
{
  "frontend/**": "frontend",
  "backend/**": "backend",
  "migrations/**": "database",
  "*.proto": "api-change"
}
```

Or pass inline:

```yaml
- uses: Mansi2221/pr-label-bot@v1
  with:
    config: '{"frontend/**": "frontend", "api/**": "backend"}'
```

## Inputs

| Input | Description | Default |
|-------|-------------|---------|
| `github-token` | Token for labeling | `${{ github.token }}` |
| `config` | JSON rules or path to config file | built-in defaults |

## Outputs

| Output | Description |
|--------|-------------|
| `labels` | Comma-separated list of labels applied |

## License

MIT
