/**
 * Integration Tools
 *
 * MCP tools for Sentry integrations and repositories.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SentryClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register integration-related tools
 */
export function registerIntegrationTools(server: McpServer, client: SentryClient): void {
  server.tool(
    'sentry_list_integrations',
    `List all integrations for an organization.

Args:
  - orgSlug: The organization slug

Returns a list of installed integrations with their status and configuration.`,
    {
      orgSlug: z.string().describe('Organization slug'),
    },
    async ({ orgSlug }) => {
      try {
        const integrations = await client.listIntegrations(orgSlug);
        return formatResponse(integrations, 'json', 'integrations');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_list_repositories',
    `List all repositories linked to an organization.

Args:
  - orgSlug: The organization slug

Returns a list of repositories with their provider and status.`,
    {
      orgSlug: z.string().describe('Organization slug'),
    },
    async ({ orgSlug }) => {
      try {
        const repos = await client.listRepositories(orgSlug);
        return formatResponse(repos, 'json', 'repositories');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
