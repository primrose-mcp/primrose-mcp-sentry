/**
 * Discover Tools
 *
 * MCP tools for Sentry Discover saved queries.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SentryClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register discover-related tools
 */
export function registerDiscoverTools(server: McpServer, client: SentryClient): void {
  server.tool(
    'sentry_list_saved_queries',
    `List saved queries (Discover) for an organization.

Args:
  - orgSlug: The organization slug

Returns a list of saved queries with their configurations.`,
    {
      orgSlug: z.string().describe('Organization slug'),
    },
    async ({ orgSlug }) => {
      try {
        const queries = await client.listSavedQueries(orgSlug);
        return formatResponse(queries, 'json', 'savedQueries');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_get_saved_query',
    `Get a specific saved query.

Args:
  - orgSlug: The organization slug
  - queryId: The query ID

Returns the saved query configuration.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      queryId: z.string().describe('Query ID'),
    },
    async ({ orgSlug, queryId }) => {
      try {
        const query = await client.getSavedQuery(orgSlug, queryId);
        return formatResponse(query, 'json', 'savedQuery');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_create_saved_query',
    `Create a new saved query (Discover).

Args:
  - orgSlug: The organization slug
  - name: Query name
  - query: Search query string
  - fields: Array of fields to display
  - orderby: Field to order by (optional)
  - projects: Array of project IDs (optional)
  - range: Time range (e.g., '24h', '7d') (optional)

Returns the created saved query.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      name: z.string().describe('Query name'),
      query: z.string().describe('Search query'),
      fields: z.array(z.string()).describe('Fields to display'),
      orderby: z.string().optional().describe('Order by field'),
      projects: z.array(z.number()).optional().describe('Project IDs'),
      range: z.string().optional().describe('Time range'),
    },
    async ({ orgSlug, name, query, fields, orderby, projects, range }) => {
      try {
        const savedQuery = await client.createSavedQuery(orgSlug, {
          name,
          query,
          fields,
          orderby,
          projects,
          range,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: 'Saved query created', savedQuery },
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
    'sentry_delete_saved_query',
    `Delete a saved query.

Args:
  - orgSlug: The organization slug
  - queryId: The query ID to delete

Returns confirmation of deletion.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      queryId: z.string().describe('Query ID'),
    },
    async ({ orgSlug, queryId }) => {
      try {
        await client.deleteSavedQuery(orgSlug, queryId);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: `Saved query ${queryId} deleted` },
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
