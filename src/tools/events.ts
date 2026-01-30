/**
 * Event Tools
 *
 * MCP tools for Sentry event management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SentryClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register event-related tools
 */
export function registerEventTools(server: McpServer, client: SentryClient): void {
  server.tool(
    'sentry_list_project_events',
    `List events for a project.

Args:
  - orgSlug: The organization slug
  - projectSlug: The project slug
  - cursor: Pagination cursor (optional)

Returns a paginated list of events.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().describe('Project slug'),
      cursor: z.string().optional().describe('Pagination cursor'),
    },
    async ({ orgSlug, projectSlug, cursor }) => {
      try {
        const result = await client.listProjectEvents(orgSlug, projectSlug, { cursor });
        return formatResponse(result, 'json', 'events');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_get_event',
    `Get detailed information about a specific event.

Args:
  - orgSlug: The organization slug
  - projectSlug: The project slug
  - eventId: The event ID

Returns full event details including context, tags, and stack traces.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().describe('Project slug'),
      eventId: z.string().describe('Event ID'),
    },
    async ({ orgSlug, projectSlug, eventId }) => {
      try {
        const event = await client.getEvent(orgSlug, projectSlug, eventId);
        return formatResponse(event, 'json', 'event');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_list_issue_events',
    `List all events for a specific issue.

Args:
  - issueId: The issue ID
  - cursor: Pagination cursor (optional)

Returns a paginated list of events for the issue.`,
    {
      issueId: z.string().describe('Issue ID'),
      cursor: z.string().optional().describe('Pagination cursor'),
    },
    async ({ issueId, cursor }) => {
      try {
        const result = await client.listIssueEvents(issueId, { cursor });
        return formatResponse(result, 'json', 'events');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_get_latest_event',
    `Get the latest event for an issue.

Args:
  - issueId: The issue ID

Returns the most recent event for the issue.`,
    {
      issueId: z.string().describe('Issue ID'),
    },
    async ({ issueId }) => {
      try {
        const event = await client.getLatestEvent(issueId);
        return formatResponse(event, 'json', 'event');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
