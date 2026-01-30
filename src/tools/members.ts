/**
 * Member Tools
 *
 * MCP tools for Sentry organization member management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SentryClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register member-related tools
 */
export function registerMemberTools(server: McpServer, client: SentryClient): void {
  server.tool(
    'sentry_list_members',
    `List all members of an organization.

Args:
  - orgSlug: The organization slug

Returns a list of members with their roles, status, and team assignments.`,
    {
      orgSlug: z.string().describe('Organization slug'),
    },
    async ({ orgSlug }) => {
      try {
        const members = await client.listMembers(orgSlug);
        return formatResponse(members, 'json', 'members');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_get_member',
    `Get detailed information about a specific member.

Args:
  - orgSlug: The organization slug
  - memberId: The member ID

Returns member details including user info, role, and team assignments.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      memberId: z.string().describe('Member ID'),
    },
    async ({ orgSlug, memberId }) => {
      try {
        const member = await client.getMember(orgSlug, memberId);
        return formatResponse(member, 'json', 'member');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_delete_member',
    `Remove a member from an organization.

Args:
  - orgSlug: The organization slug
  - memberId: The member ID to remove

Returns confirmation of removal.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      memberId: z.string().describe('Member ID'),
    },
    async ({ orgSlug, memberId }) => {
      try {
        await client.deleteMember(orgSlug, memberId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: `Member ${memberId} removed` },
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
