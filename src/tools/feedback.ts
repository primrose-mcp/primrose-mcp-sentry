/**
 * User Feedback Tools
 *
 * MCP tools for Sentry user feedback.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SentryClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register user feedback-related tools
 */
export function registerFeedbackTools(server: McpServer, client: SentryClient): void {
  server.tool(
    'sentry_list_user_feedback',
    `List user feedback for a project.

Args:
  - orgSlug: The organization slug
  - projectSlug: The project slug

Returns a list of user feedback submissions with their associated events.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().describe('Project slug'),
    },
    async ({ orgSlug, projectSlug }) => {
      try {
        const feedback = await client.listUserFeedback(orgSlug, projectSlug);
        return formatResponse(feedback, 'json', 'feedback');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
