/**
 * Sentry MCP Server - Main Entry Point
 *
 * This file sets up the MCP server using Cloudflare's Agents SDK.
 * It supports both stateless (McpServer) and stateful (McpAgent) modes.
 *
 * MULTI-TENANT ARCHITECTURE:
 * Tenant credentials (auth tokens) are parsed from request headers,
 * allowing a single server deployment to serve multiple customers.
 *
 * Required Headers:
 * - X-Sentry-Auth-Token: Sentry authentication token
 *
 * Optional Headers:
 * - X-Sentry-Base-URL: Override the default Sentry API base URL
 * - X-Sentry-Org-Slug: Default organization slug
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { McpAgent } from 'agents/mcp';
import { createSentryClient } from './client.js';
import {
  registerDiscoverTools,
  registerEventTools,
  registerFeedbackTools,
  registerIntegrationTools,
  registerIssueTools,
  registerKeyTools,
  registerMemberTools,
  registerMonitorTools,
  registerOrganizationTools,
  registerProjectTools,
  registerReleaseTools,
  registerTeamTools,
} from './tools/index.js';
import {
  type Env,
  type TenantCredentials,
  parseTenantCredentials,
  validateCredentials,
} from './types/env.js';

// =============================================================================
// MCP Server Configuration
// =============================================================================

const SERVER_NAME = 'primrose-mcp-sentry';
const SERVER_VERSION = '1.0.0';

// =============================================================================
// MCP Agent (Stateful - uses Durable Objects)
// =============================================================================

/**
 * McpAgent provides stateful MCP sessions backed by Durable Objects.
 *
 * @deprecated For multi-tenant support, use stateless mode with per-request credentials
 */
export class SentryMcpAgent extends McpAgent<Env> {
  server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  async init() {
    throw new Error(
      'Stateful mode (McpAgent) is not supported for multi-tenant deployments. ' +
        'Use the stateless /mcp endpoint with X-Sentry-Auth-Token header instead.'
    );
  }
}

// =============================================================================
// Stateless MCP Server (Recommended - no Durable Objects needed)
// =============================================================================

/**
 * Creates a stateless MCP server instance with tenant-specific credentials.
 */
function createStatelessServer(credentials: TenantCredentials): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  const client = createSentryClient(credentials);

  // Register all tools
  registerOrganizationTools(server, client);
  registerProjectTools(server, client);
  registerTeamTools(server, client);
  registerIssueTools(server, client);
  registerEventTools(server, client);
  registerReleaseTools(server, client);
  registerMemberTools(server, client);
  registerMonitorTools(server, client);
  registerKeyTools(server, client);
  registerDiscoverTools(server, client);
  registerIntegrationTools(server, client);
  registerFeedbackTools(server, client);

  // Test connection tool
  server.tool('sentry_test_connection', 'Test the connection to the Sentry API', {}, async () => {
    try {
      const result = await client.testConnection();
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          },
        ],
        isError: true,
      };
    }
  });

  return server;
}

// =============================================================================
// Worker Export
// =============================================================================

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok', server: SERVER_NAME }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Stateless MCP endpoint
    if (url.pathname === '/mcp' && request.method === 'POST') {
      const credentials = parseTenantCredentials(request);

      try {
        validateCredentials(credentials);
      } catch (error) {
        return new Response(
          JSON.stringify({
            error: 'Unauthorized',
            message: error instanceof Error ? error.message : 'Invalid credentials',
            required_headers: ['X-Sentry-Auth-Token'],
          }),
          {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      const server = createStatelessServer(credentials);
      const { createMcpHandler } = await import('agents/mcp');
      const handler = createMcpHandler(server);
      return handler(request, env, ctx);
    }

    // SSE endpoint (requires Durable Objects)
    if (url.pathname === '/sse') {
      return new Response('SSE endpoint requires Durable Objects. Enable in wrangler.jsonc.', {
        status: 501,
      });
    }

    // Default response
    return new Response(
      JSON.stringify({
        name: SERVER_NAME,
        version: SERVER_VERSION,
        description: 'Sentry MCP Server for error tracking and monitoring',
        endpoints: {
          mcp: '/mcp (POST) - Streamable HTTP MCP endpoint',
          health: '/health - Health check',
        },
        authentication: {
          description: 'Pass tenant credentials via request headers',
          required_headers: {
            'X-Sentry-Auth-Token': 'Sentry authentication token',
          },
          optional_headers: {
            'X-Sentry-Base-URL':
              'Override the default Sentry API base URL (default: https://sentry.io/api/0)',
            'X-Sentry-Org-Slug': 'Default organization slug',
          },
        },
        tools: [
          // Organizations
          'sentry_list_organizations',
          'sentry_get_organization',
          'sentry_get_organization_stats',
          // Projects
          'sentry_list_projects',
          'sentry_get_project',
          'sentry_create_project',
          'sentry_update_project',
          'sentry_delete_project',
          'sentry_get_project_stats',
          // Teams
          'sentry_list_teams',
          'sentry_get_team',
          'sentry_create_team',
          'sentry_update_team',
          'sentry_delete_team',
          'sentry_list_team_projects',
          // Issues
          'sentry_list_issues',
          'sentry_get_issue',
          'sentry_update_issue',
          'sentry_resolve_issue',
          'sentry_ignore_issue',
          'sentry_delete_issue',
          'sentry_bulk_update_issues',
          // Events
          'sentry_list_project_events',
          'sentry_get_event',
          'sentry_list_issue_events',
          'sentry_get_latest_event',
          // Releases
          'sentry_list_releases',
          'sentry_get_release',
          'sentry_create_release',
          'sentry_update_release',
          'sentry_delete_release',
          'sentry_list_deploys',
          'sentry_create_deploy',
          'sentry_list_release_commits',
          // Members
          'sentry_list_members',
          'sentry_get_member',
          'sentry_delete_member',
          // Monitors (Crons)
          'sentry_list_monitors',
          'sentry_get_monitor',
          'sentry_create_monitor',
          'sentry_update_monitor',
          'sentry_delete_monitor',
          'sentry_list_monitor_checkins',
          // Client Keys (DSN)
          'sentry_list_client_keys',
          'sentry_create_client_key',
          'sentry_delete_client_key',
          // Discover (Saved Queries)
          'sentry_list_saved_queries',
          'sentry_get_saved_query',
          'sentry_create_saved_query',
          'sentry_delete_saved_query',
          // Integrations
          'sentry_list_integrations',
          'sentry_list_repositories',
          // User Feedback
          'sentry_list_user_feedback',
          // Connection
          'sentry_test_connection',
        ],
      }),
      {
        headers: { 'Content-Type': 'application/json' },
      }
    );
  },
};
