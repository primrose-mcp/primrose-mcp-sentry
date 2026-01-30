/**
 * Team Tools
 *
 * MCP tools for Sentry team management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SentryClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register team-related tools
 */
export function registerTeamTools(server: McpServer, client: SentryClient): void {
  server.tool(
    'sentry_list_teams',
    `List all teams in an organization.

Args:
  - orgSlug: The organization slug

Returns a list of teams with their slugs, names, and member counts.`,
    {
      orgSlug: z.string().describe('Organization slug'),
    },
    async ({ orgSlug }) => {
      try {
        const teams = await client.listTeams(orgSlug);
        return formatResponse(teams, 'json', 'teams');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_get_team',
    `Get detailed information about a specific team.

Args:
  - orgSlug: The organization slug
  - teamSlug: The team slug

Returns team details including projects and external integrations.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      teamSlug: z.string().describe('Team slug'),
    },
    async ({ orgSlug, teamSlug }) => {
      try {
        const team = await client.getTeam(orgSlug, teamSlug);
        return formatResponse(team, 'json', 'team');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_create_team',
    `Create a new team in an organization.

Args:
  - orgSlug: The organization slug
  - name: Team name
  - slug: Team slug (optional, auto-generated if not provided)

Returns the created team.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      name: z.string().describe('Team name'),
      slug: z.string().optional().describe('Team slug'),
    },
    async ({ orgSlug, name, slug }) => {
      try {
        const team = await client.createTeam(orgSlug, { name, slug });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Team created', team }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_update_team',
    `Update an existing team.

Args:
  - orgSlug: The organization slug
  - teamSlug: The team slug
  - name: New team name (optional)
  - slug: New team slug (optional)

Returns the updated team.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      teamSlug: z.string().describe('Team slug'),
      name: z.string().optional().describe('New team name'),
      slug: z.string().optional().describe('New team slug'),
    },
    async ({ orgSlug, teamSlug, ...updates }) => {
      try {
        const team = await client.updateTeam(orgSlug, teamSlug, updates);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Team updated', team }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_delete_team',
    `Delete a team from an organization.

Args:
  - orgSlug: The organization slug
  - teamSlug: The team slug to delete

Returns confirmation of deletion.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      teamSlug: z.string().describe('Team slug'),
    },
    async ({ orgSlug, teamSlug }) => {
      try {
        await client.deleteTeam(orgSlug, teamSlug);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: `Team ${teamSlug} deleted` },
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
    'sentry_list_team_projects',
    `List all projects assigned to a team.

Args:
  - orgSlug: The organization slug
  - teamSlug: The team slug

Returns a list of projects for the team.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      teamSlug: z.string().describe('Team slug'),
    },
    async ({ orgSlug, teamSlug }) => {
      try {
        const projects = await client.listTeamProjects(orgSlug, teamSlug);
        return formatResponse(projects, 'json', 'projects');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
