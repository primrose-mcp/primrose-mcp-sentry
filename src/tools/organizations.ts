/**
 * Organization Tools
 *
 * MCP tools for Sentry organization management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SentryClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register organization-related tools
 */
export function registerOrganizationTools(server: McpServer, client: SentryClient): void {
  server.tool(
    'sentry_list_organizations',
    `List all organizations the authenticated user has access to.

Returns a list of organizations with their slugs, names, and basic info.`,
    {},
    async () => {
      try {
        const orgs = await client.listOrganizations();
        return formatResponse(orgs, 'json', 'organizations');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_get_organization',
    `Get detailed information about a specific organization.

Args:
  - orgSlug: The organization slug

Returns organization details including features, settings, and quotas.`,
    {
      orgSlug: z.string().describe('Organization slug'),
    },
    async ({ orgSlug }) => {
      try {
        const org = await client.getOrganization(orgSlug);
        return formatResponse(org, 'json', 'organization');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_get_organization_stats',
    `Get event statistics for an organization.

Args:
  - orgSlug: The organization slug
  - stat: The stat to query (e.g., 'received', 'rejected', 'blacklisted')
  - since: Unix timestamp for start time (optional)
  - until: Unix timestamp for end time (optional)

Returns time-series data of event counts.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      stat: z.string().default('received').describe('Stat type to query'),
      since: z.number().optional().describe('Unix timestamp for start'),
      until: z.number().optional().describe('Unix timestamp for end'),
    },
    async ({ orgSlug, stat, since, until }) => {
      try {
        const stats = await client.getOrganizationStats(orgSlug, stat, since, until);
        return formatResponse(stats, 'json', 'stats');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
