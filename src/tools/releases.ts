/**
 * Release Tools
 *
 * MCP tools for Sentry release management.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SentryClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register release-related tools
 */
export function registerReleaseTools(server: McpServer, client: SentryClient): void {
  server.tool(
    'sentry_list_releases',
    `List releases for an organization.

Args:
  - orgSlug: The organization slug
  - projectSlug: Filter by project (optional)

Returns a list of releases with version info, commit counts, and deploy info.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().optional().describe('Project slug to filter by'),
    },
    async ({ orgSlug, projectSlug }) => {
      try {
        const releases = await client.listReleases(orgSlug, projectSlug);
        return formatResponse(releases, 'json', 'releases');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_get_release',
    `Get detailed information about a specific release.

Args:
  - orgSlug: The organization slug
  - version: The release version identifier

Returns release details including commits, authors, and project info.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      version: z.string().describe('Release version'),
    },
    async ({ orgSlug, version }) => {
      try {
        const release = await client.getRelease(orgSlug, version);
        return formatResponse(release, 'json', 'release');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_create_release',
    `Create a new release.

Args:
  - orgSlug: The organization slug
  - version: The release version identifier
  - projects: Array of project slugs to associate with the release
  - ref: Git ref (commit SHA or tag) (optional)
  - url: URL for the release (optional)
  - dateReleased: ISO 8601 date when released (optional)

Returns the created release.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      version: z.string().describe('Release version'),
      projects: z.array(z.string()).describe('Project slugs'),
      ref: z.string().optional().describe('Git ref'),
      url: z.string().optional().describe('Release URL'),
      dateReleased: z.string().optional().describe('ISO 8601 release date'),
    },
    async ({ orgSlug, version, projects, ref, url, dateReleased }) => {
      try {
        const release = await client.createRelease(orgSlug, {
          version,
          projects,
          ref,
          url,
          dateReleased,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: 'Release created', release },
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
    'sentry_update_release',
    `Update an existing release.

Args:
  - orgSlug: The organization slug
  - version: The release version identifier
  - ref: New git ref (optional)
  - url: New URL (optional)
  - dateReleased: New release date (optional)

Returns the updated release.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      version: z.string().describe('Release version'),
      ref: z.string().optional().describe('New git ref'),
      url: z.string().optional().describe('New URL'),
      dateReleased: z.string().optional().describe('New release date'),
    },
    async ({ orgSlug, version, ...updates }) => {
      try {
        const release = await client.updateRelease(orgSlug, version, updates);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: 'Release updated', release },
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
    'sentry_delete_release',
    `Delete a release.

Args:
  - orgSlug: The organization slug
  - version: The release version to delete

Returns confirmation of deletion.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      version: z.string().describe('Release version'),
    },
    async ({ orgSlug, version }) => {
      try {
        await client.deleteRelease(orgSlug, version);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: `Release ${version} deleted` },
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
    'sentry_list_deploys',
    `List deploys for a release.

Args:
  - orgSlug: The organization slug
  - version: The release version

Returns a list of deployments for the release.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      version: z.string().describe('Release version'),
    },
    async ({ orgSlug, version }) => {
      try {
        const deploys = await client.listDeploys(orgSlug, version);
        return formatResponse(deploys, 'json', 'deploys');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_create_deploy',
    `Create a deploy for a release.

Args:
  - orgSlug: The organization slug
  - version: The release version
  - environment: Environment name (e.g., 'production', 'staging')
  - name: Deploy name (optional)
  - url: Deploy URL (optional)
  - dateStarted: ISO 8601 start date (optional)
  - dateFinished: ISO 8601 finish date (optional)

Returns the created deploy.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      version: z.string().describe('Release version'),
      environment: z.string().describe('Environment name'),
      name: z.string().optional().describe('Deploy name'),
      url: z.string().optional().describe('Deploy URL'),
      dateStarted: z.string().optional().describe('ISO 8601 start date'),
      dateFinished: z.string().optional().describe('ISO 8601 finish date'),
    },
    async ({ orgSlug, version, environment, name, url, dateStarted, dateFinished }) => {
      try {
        const deploy = await client.createDeploy(orgSlug, version, {
          environment,
          name,
          url,
          dateStarted,
          dateFinished,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Deploy created', deploy }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_list_release_commits',
    `List commits associated with a release.

Args:
  - orgSlug: The organization slug
  - version: The release version

Returns a list of commits for the release.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      version: z.string().describe('Release version'),
    },
    async ({ orgSlug, version }) => {
      try {
        const commits = await client.listReleaseCommits(orgSlug, version);
        return formatResponse(commits, 'json', 'commits');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
