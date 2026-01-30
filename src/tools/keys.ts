/**
 * Client Key Tools (DSN)
 *
 * MCP tools for Sentry client key management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SentryClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register client key-related tools
 */
export function registerKeyTools(server: McpServer, client: SentryClient): void {
  server.tool(
    'sentry_list_client_keys',
    `List client keys (DSNs) for a project.

Args:
  - orgSlug: The organization slug
  - projectSlug: The project slug

Returns a list of client keys with their DSN values.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().describe('Project slug'),
    },
    async ({ orgSlug, projectSlug }) => {
      try {
        const keys = await client.listClientKeys(orgSlug, projectSlug);
        return formatResponse(keys, 'json', 'keys');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_create_client_key',
    `Create a new client key (DSN) for a project.

Args:
  - orgSlug: The organization slug
  - projectSlug: The project slug
  - name: Name for the key

Returns the created client key with its DSN.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().describe('Project slug'),
      name: z.string().describe('Key name'),
    },
    async ({ orgSlug, projectSlug, name }) => {
      try {
        const key = await client.createClientKey(orgSlug, projectSlug, { name });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: 'Client key created', key },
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

  server.tool(
    'sentry_delete_client_key',
    `Delete a client key (DSN).

Args:
  - orgSlug: The organization slug
  - projectSlug: The project slug
  - keyId: The key ID to delete

Returns confirmation of deletion.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().describe('Project slug'),
      keyId: z.string().describe('Key ID'),
    },
    async ({ orgSlug, projectSlug, keyId }) => {
      try {
        await client.deleteClientKey(orgSlug, projectSlug, keyId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: `Client key ${keyId} deleted` },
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
