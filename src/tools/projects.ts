/**
 * Project Tools
 *
 * MCP tools for Sentry project management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SentryClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register project-related tools
 */
export function registerProjectTools(server: McpServer, client: SentryClient): void {
  server.tool(
    'sentry_list_projects',
    `List all projects for an organization.

Args:
  - orgSlug: The organization slug

Returns a list of projects with their slugs, names, platforms, and status.`,
    {
      orgSlug: z.string().describe('Organization slug'),
    },
    async ({ orgSlug }) => {
      try {
        const projects = await client.listProjects(orgSlug);
        return formatResponse(projects, 'json', 'projects');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_get_project',
    `Get detailed information about a specific project.

Args:
  - orgSlug: The organization slug
  - projectSlug: The project slug

Returns project details including settings, latest release, and plugins.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().describe('Project slug'),
    },
    async ({ orgSlug, projectSlug }) => {
      try {
        const project = await client.getProject(orgSlug, projectSlug);
        return formatResponse(project, 'json', 'project');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_create_project',
    `Create a new project in an organization.

Args:
  - orgSlug: The organization slug
  - teamSlug: The team slug to assign the project to
  - name: Project name
  - platform: Platform type (optional, e.g., 'javascript', 'python', 'node')

Returns the created project.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      teamSlug: z.string().describe('Team slug'),
      name: z.string().describe('Project name'),
      platform: z.string().optional().describe('Platform type'),
    },
    async ({ orgSlug, teamSlug, name, platform }) => {
      try {
        const project = await client.createProject(orgSlug, teamSlug, { name, platform });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Project created', project }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_update_project',
    `Update an existing project.

Args:
  - orgSlug: The organization slug
  - projectSlug: The project slug
  - name: New project name (optional)
  - platform: New platform type (optional)
  - isBookmarked: Bookmark status (optional)

Returns the updated project.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().describe('Project slug'),
      name: z.string().optional().describe('New project name'),
      platform: z.string().optional().describe('New platform type'),
      isBookmarked: z.boolean().optional().describe('Bookmark status'),
    },
    async ({ orgSlug, projectSlug, ...updates }) => {
      try {
        const project = await client.updateProject(orgSlug, projectSlug, updates);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Project updated', project }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_delete_project',
    `Delete a project. This action is irreversible.

Args:
  - orgSlug: The organization slug
  - projectSlug: The project slug to delete

Returns confirmation of deletion.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().describe('Project slug'),
    },
    async ({ orgSlug, projectSlug }) => {
      try {
        await client.deleteProject(orgSlug, projectSlug);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: `Project ${projectSlug} deleted` },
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
    'sentry_get_project_stats',
    `Get event statistics for a project.

Args:
  - orgSlug: The organization slug
  - projectSlug: The project slug
  - stat: The stat to query (default: 'received')
  - since: Unix timestamp for start time (optional)
  - until: Unix timestamp for end time (optional)

Returns time-series data of event counts.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().describe('Project slug'),
      stat: z.string().default('received').describe('Stat type'),
      since: z.number().optional().describe('Unix timestamp for start'),
      until: z.number().optional().describe('Unix timestamp for end'),
    },
    async ({ orgSlug, projectSlug, stat, since, until }) => {
      try {
        const stats = await client.getProjectStats(orgSlug, projectSlug, stat, since, until);
        return formatResponse(stats, 'json', 'stats');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
