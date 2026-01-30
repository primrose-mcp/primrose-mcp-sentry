/**
 * Issue Tools
 *
 * MCP tools for Sentry issue management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SentryClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register issue-related tools
 */
export function registerIssueTools(server: McpServer, client: SentryClient): void {
  server.tool(
    'sentry_list_issues',
    `List issues for an organization, optionally filtered by project and query.

Args:
  - orgSlug: The organization slug
  - projectSlug: Filter by project (optional)
  - query: Search query in Sentry query syntax (optional)
  - cursor: Pagination cursor (optional)

Returns a paginated list of issues with their status, counts, and metadata.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().optional().describe('Project slug to filter by'),
      query: z.string().optional().describe('Search query'),
      cursor: z.string().optional().describe('Pagination cursor'),
    },
    async ({ orgSlug, projectSlug, query, cursor }) => {
      try {
        const result = await client.listIssues(orgSlug, { projectSlug, query, cursor });
        return formatResponse(result, 'json', 'issues');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_get_issue',
    `Get detailed information about a specific issue.

Args:
  - issueId: The issue ID

Returns issue details including activity, tags, and related releases.`,
    {
      issueId: z.string().describe('Issue ID'),
    },
    async ({ issueId }) => {
      try {
        const issue = await client.getIssue(issueId);
        return formatResponse(issue, 'json', 'issue');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_update_issue',
    `Update an issue's status or properties.

Args:
  - issueId: The issue ID
  - status: New status ('resolved', 'unresolved', 'ignored') (optional)
  - assignedTo: User ID to assign to (optional)
  - hasSeen: Mark as seen (optional)
  - isBookmarked: Bookmark status (optional)

Returns the updated issue.`,
    {
      issueId: z.string().describe('Issue ID'),
      status: z
        .enum(['resolved', 'unresolved', 'ignored'])
        .optional()
        .describe('New status'),
      assignedTo: z.string().optional().describe('User ID to assign to'),
      hasSeen: z.boolean().optional().describe('Mark as seen'),
      isBookmarked: z.boolean().optional().describe('Bookmark status'),
    },
    async ({ issueId, ...updates }) => {
      try {
        const issue = await client.updateIssue(issueId, updates);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Issue updated', issue }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_resolve_issue',
    `Resolve an issue.

Args:
  - issueId: The issue ID

Returns the resolved issue.`,
    {
      issueId: z.string().describe('Issue ID'),
    },
    async ({ issueId }) => {
      try {
        const issue = await client.updateIssue(issueId, { status: 'resolved' });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Issue resolved', issue }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_ignore_issue',
    `Ignore an issue.

Args:
  - issueId: The issue ID

Returns the ignored issue.`,
    {
      issueId: z.string().describe('Issue ID'),
    },
    async ({ issueId }) => {
      try {
        const issue = await client.updateIssue(issueId, { status: 'ignored' });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Issue ignored', issue }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_delete_issue',
    `Delete an issue. This action is irreversible.

Args:
  - issueId: The issue ID

Returns confirmation of deletion.`,
    {
      issueId: z.string().describe('Issue ID'),
    },
    async ({ issueId }) => {
      try {
        await client.deleteIssue(issueId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: `Issue ${issueId} deleted` }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_bulk_update_issues',
    `Bulk update multiple issues at once.

Args:
  - orgSlug: The organization slug
  - issueIds: Array of issue IDs to update
  - status: New status for all issues ('resolved', 'unresolved', 'ignored') (optional)
  - assignedTo: User ID to assign all issues to (optional)

Returns the count of updated issues.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      issueIds: z.array(z.string()).describe('Array of issue IDs'),
      status: z
        .enum(['resolved', 'unresolved', 'ignored'])
        .optional()
        .describe('New status'),
      assignedTo: z.string().optional().describe('User ID to assign to'),
    },
    async ({ orgSlug, issueIds, ...updates }) => {
      try {
        const result = await client.bulkUpdateIssues(orgSlug, issueIds, updates);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: `Updated ${result.updated} issues`, ...result },
                null,
                2
              ),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
