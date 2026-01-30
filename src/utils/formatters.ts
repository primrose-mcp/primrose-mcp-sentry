/**
 * Response Formatting Utilities
 *
 * Helpers for formatting tool responses in JSON or Markdown.
 */

import type { Issue, PaginatedResponse, Project, Release, ResponseFormat, Team } from '../types/entities.js';
import { SentryApiError, formatErrorForLogging } from './errors.js';

/**
 * MCP tool response type
 */
export interface ToolResponse {
  [key: string]: unknown;
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

/**
 * Format a successful response
 */
export function formatResponse(
  data: unknown,
  format: ResponseFormat,
  entityType: string
): ToolResponse {
  if (format === 'markdown') {
    return {
      content: [{ type: 'text', text: formatAsMarkdown(data, entityType) }],
    };
  }
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

/**
 * Format an error response
 */
export function formatError(error: unknown): ToolResponse {
  const errorInfo = formatErrorForLogging(error);

  let message: string;
  if (error instanceof SentryApiError) {
    message = `Error: ${error.message}`;
    if (error.retryable) {
      message += ' (retryable)';
    }
  } else if (error instanceof Error) {
    message = `Error: ${error.message}`;
  } else {
    message = `Error: ${String(error)}`;
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({ error: message, details: errorInfo }, null, 2),
      },
    ],
    isError: true,
  };
}

/**
 * Format data as Markdown
 */
function formatAsMarkdown(data: unknown, entityType: string): string {
  if (isPaginatedResponse(data)) {
    return formatPaginatedAsMarkdown(data, entityType);
  }

  if (Array.isArray(data)) {
    return formatArrayAsMarkdown(data, entityType);
  }

  if (typeof data === 'object' && data !== null) {
    return formatObjectAsMarkdown(data as Record<string, unknown>, entityType);
  }

  return String(data);
}

/**
 * Type guard for paginated response
 */
function isPaginatedResponse(data: unknown): data is PaginatedResponse<unknown> {
  return (
    typeof data === 'object' &&
    data !== null &&
    'items' in data &&
    Array.isArray((data as PaginatedResponse<unknown>).items)
  );
}

/**
 * Format paginated response as Markdown
 */
function formatPaginatedAsMarkdown(data: PaginatedResponse<unknown>, entityType: string): string {
  const lines: string[] = [];

  lines.push(`## ${capitalize(entityType)}`);
  lines.push('');
  lines.push(`**Showing:** ${data.count}`);

  if (data.hasMore) {
    lines.push(`**More available:** Yes (cursor: \`${data.nextCursor}\`)`);
  }
  lines.push('');

  if (data.items.length === 0) {
    lines.push('_No items found._');
    return lines.join('\n');
  }

  switch (entityType) {
    case 'issues':
      lines.push(formatIssuesTable(data.items as Issue[]));
      break;
    case 'projects':
      lines.push(formatProjectsTable(data.items as Project[]));
      break;
    case 'teams':
      lines.push(formatTeamsTable(data.items as Team[]));
      break;
    case 'releases':
      lines.push(formatReleasesTable(data.items as Release[]));
      break;
    default:
      lines.push(formatGenericTable(data.items));
  }

  return lines.join('\n');
}

/**
 * Format issues as Markdown table
 */
function formatIssuesTable(issues: Issue[]): string {
  const lines: string[] = [];
  lines.push('| ID | Title | Status | Level | Count | Last Seen |');
  lines.push('|---|---|---|---|---|---|');

  for (const issue of issues) {
    lines.push(
      `| ${issue.shortId} | ${truncate(issue.title, 50)} | ${issue.status} | ${issue.level} | ${issue.count} | ${formatDate(issue.lastSeen)} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format projects as Markdown table
 */
function formatProjectsTable(projects: Project[]): string {
  const lines: string[] = [];
  lines.push('| Slug | Name | Platform | Created |');
  lines.push('|---|---|---|---|');

  for (const project of projects) {
    lines.push(
      `| ${project.slug} | ${project.name} | ${project.platform || '-'} | ${formatDate(project.dateCreated)} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format teams as Markdown table
 */
function formatTeamsTable(teams: Team[]): string {
  const lines: string[] = [];
  lines.push('| Slug | Name | Members | Created |');
  lines.push('|---|---|---|---|');

  for (const team of teams) {
    lines.push(
      `| ${team.slug} | ${team.name} | ${team.memberCount} | ${formatDate(team.dateCreated)} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format releases as Markdown table
 */
function formatReleasesTable(releases: Release[]): string {
  const lines: string[] = [];
  lines.push('| Version | New Issues | Commits | Deploys | Created |');
  lines.push('|---|---|---|---|---|');

  for (const release of releases) {
    lines.push(
      `| ${release.shortVersion || release.version} | ${release.newGroups} | ${release.commitCount} | ${release.deployCount} | ${formatDate(release.dateCreated)} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format a generic array as Markdown table
 */
function formatGenericTable(items: unknown[]): string {
  if (items.length === 0) return '_No items_';

  const first = items[0] as Record<string, unknown>;
  const keys = Object.keys(first).slice(0, 5);

  const lines: string[] = [];
  lines.push(`| ${keys.join(' | ')} |`);
  lines.push(`|${keys.map(() => '---').join('|')}|`);

  for (const item of items) {
    const record = item as Record<string, unknown>;
    const values = keys.map((k) => String(record[k] ?? '-'));
    lines.push(`| ${values.join(' | ')} |`);
  }

  return lines.join('\n');
}

/**
 * Format an array as Markdown
 */
function formatArrayAsMarkdown(data: unknown[], entityType: string): string {
  switch (entityType) {
    case 'issues':
      return formatIssuesTable(data as Issue[]);
    case 'projects':
      return formatProjectsTable(data as Project[]);
    case 'teams':
      return formatTeamsTable(data as Team[]);
    case 'releases':
      return formatReleasesTable(data as Release[]);
    default:
      return formatGenericTable(data);
  }
}

/**
 * Format a single object as Markdown
 */
function formatObjectAsMarkdown(data: Record<string, unknown>, entityType: string): string {
  const lines: string[] = [];
  lines.push(`## ${capitalize(entityType.replace(/s$/, ''))}`);
  lines.push('');

  for (const [key, value] of Object.entries(data)) {
    if (value === null || value === undefined) continue;

    if (typeof value === 'object') {
      lines.push(`**${formatKey(key)}:**`);
      lines.push('```json');
      lines.push(JSON.stringify(value, null, 2));
      lines.push('```');
    } else {
      lines.push(`**${formatKey(key)}:** ${value}`);
    }
  }

  return lines.join('\n');
}

/**
 * Capitalize first letter
 */
function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Format a key for display (camelCase to Title Case)
 */
function formatKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

/**
 * Truncate a string to a maximum length
 */
function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 3) + '...';
}

/**
 * Format a date string
 */
function formatDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return date.toISOString().split('T')[0];
  } catch {
    return dateStr;
  }
}
