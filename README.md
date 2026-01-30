# Sentry MCP Server

[![Primrose MCP](https://img.shields.io/badge/Primrose-MCP-blue)](https://primrose.dev/mcp/sentry)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-orange)](https://workers.cloudflare.com/)

A Model Context Protocol (MCP) server for Sentry, enabling error tracking, performance monitoring, and application debugging.

## Features

- **Organizations** - Organization management
- **Projects** - Project configuration
- **Teams** - Team management
- **Issues** - Error and issue tracking
- **Events** - Event and error details
- **Releases** - Release tracking and management
- **Members** - Team member management
- **Monitors** - Cron monitoring and uptime
- **Keys** - DSN and API key management
- **Discover** - Query and analytics
- **Integrations** - Third-party integrations
- **Feedback** - User feedback collection

## Quick Start

### Recommended: Primrose SDK

The easiest way to use this MCP server is with the Primrose SDK:

```bash
npm install primrose-mcp
```

```typescript
import { PrimroseMCP } from 'primrose-mcp';

const client = new PrimroseMCP({
  server: 'sentry',
  credentials: {
    authToken: 'your-sentry-auth-token'
  }
});
```

### Manual Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Deploy to Cloudflare Workers:
   ```bash
   npm run deploy
   ```

## Configuration

### Required Headers

| Header | Description |
|--------|-------------|
| `X-Sentry-Auth-Token` | Sentry authentication token |

### Optional Headers

| Header | Description |
|--------|-------------|
| `X-Sentry-Base-URL` | Override API base URL (default: https://sentry.io/api/0) |
| `X-Sentry-Org-Slug` | Default organization slug |

## Available Tools

### Organizations
- `sentry_list_organizations` - List all organizations
- `sentry_get_organization` - Get organization details
- `sentry_update_organization` - Update organization settings

### Projects
- `sentry_list_projects` - List all projects
- `sentry_get_project` - Get project details
- `sentry_create_project` - Create a new project
- `sentry_update_project` - Update project settings
- `sentry_delete_project` - Delete project

### Teams
- `sentry_list_teams` - List teams in organization
- `sentry_get_team` - Get team details
- `sentry_create_team` - Create a new team
- `sentry_update_team` - Update team settings
- `sentry_delete_team` - Delete team

### Issues
- `sentry_list_issues` - List project issues
- `sentry_get_issue` - Get issue details
- `sentry_update_issue` - Update issue status
- `sentry_delete_issue` - Delete/discard issue
- `sentry_bulk_update_issues` - Bulk update issues

### Events
- `sentry_list_events` - List events for an issue
- `sentry_get_event` - Get event details
- `sentry_get_latest_event` - Get latest event

### Releases
- `sentry_list_releases` - List releases
- `sentry_get_release` - Get release details
- `sentry_create_release` - Create a release
- `sentry_update_release` - Update release
- `sentry_delete_release` - Delete release
- `sentry_list_release_files` - List release artifacts

### Monitors (Cron)
- `sentry_list_monitors` - List cron monitors
- `sentry_get_monitor` - Get monitor details
- `sentry_create_monitor` - Create monitor
- `sentry_update_monitor` - Update monitor
- `sentry_delete_monitor` - Delete monitor

### Discover
- `sentry_discover_query` - Run discover queries
- `sentry_get_event_stats` - Get event statistics

### Feedback
- `sentry_list_feedback` - List user feedback
- `sentry_get_feedback` - Get feedback details

## Development

```bash
# Install dependencies
npm install

# Run locally
npm run dev

# Type checking
npm run typecheck

# Deploy to Cloudflare
npm run deploy
```

## Related Resources

- [Primrose SDK Documentation](https://primrose.dev/docs)
- [Sentry API Documentation](https://docs.sentry.io/api/)
- [Sentry Developer Hub](https://develop.sentry.dev/)
- [Model Context Protocol](https://modelcontextprotocol.io/)
