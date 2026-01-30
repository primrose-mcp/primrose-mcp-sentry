/**
 * Monitor Tools (Crons)
 *
 * MCP tools for Sentry cron monitoring.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { SentryClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register monitor-related tools
 */
export function registerMonitorTools(server: McpServer, client: SentryClient): void {
  server.tool(
    'sentry_list_monitors',
    `List all cron monitors for an organization.

Args:
  - orgSlug: The organization slug

Returns a list of monitors with their status and configuration.`,
    {
      orgSlug: z.string().describe('Organization slug'),
    },
    async ({ orgSlug }) => {
      try {
        const monitors = await client.listMonitors(orgSlug);
        return formatResponse(monitors, 'json', 'monitors');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_get_monitor',
    `Get detailed information about a specific monitor.

Args:
  - orgSlug: The organization slug
  - monitorSlug: The monitor slug

Returns monitor details including configuration and environment status.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      monitorSlug: z.string().describe('Monitor slug'),
    },
    async ({ orgSlug, monitorSlug }) => {
      try {
        const monitor = await client.getMonitor(orgSlug, monitorSlug);
        return formatResponse(monitor, 'json', 'monitor');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  server.tool(
    'sentry_create_monitor',
    `Create a new cron monitor.

Args:
  - orgSlug: The organization slug
  - projectSlug: The project slug
  - name: Monitor name
  - scheduleType: 'crontab' or 'interval'
  - schedule: Cron expression (for crontab) or [interval, unit] (for interval)
  - slug: Monitor slug (optional)
  - timezone: Timezone for the schedule (optional)
  - checkinMargin: Allowed late check-in minutes (optional)
  - maxRuntime: Maximum runtime minutes (optional)

Returns the created monitor.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      projectSlug: z.string().describe('Project slug'),
      name: z.string().describe('Monitor name'),
      scheduleType: z.enum(['crontab', 'interval']).describe('Schedule type'),
      schedule: z.string().describe('Cron expression or interval config'),
      slug: z.string().optional().describe('Monitor slug'),
      timezone: z.string().optional().describe('Timezone'),
      checkinMargin: z.number().optional().describe('Check-in margin in minutes'),
      maxRuntime: z.number().optional().describe('Max runtime in minutes'),
    },
    async ({ orgSlug, projectSlug, name, scheduleType, schedule, slug, timezone, checkinMargin, maxRuntime }) => {
      try {
        const monitor = await client.createMonitor(orgSlug, projectSlug, {
          name,
          slug,
          type: 'cron_job',
          config: {
            schedule_type: scheduleType,
            schedule,
            timezone,
            checkin_margin: checkinMargin,
            max_runtime: maxRuntime,
          },
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: 'Monitor created', monitor },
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
    'sentry_update_monitor',
    `Update an existing monitor.

Args:
  - orgSlug: The organization slug
  - monitorSlug: The monitor slug
  - name: New name (optional)
  - status: New status ('active' or 'disabled') (optional)
  - schedule: New schedule (optional)
  - timezone: New timezone (optional)

Returns the updated monitor.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      monitorSlug: z.string().describe('Monitor slug'),
      name: z.string().optional().describe('New name'),
      status: z.enum(['active', 'disabled']).optional().describe('New status'),
      schedule: z.string().optional().describe('New schedule'),
      timezone: z.string().optional().describe('New timezone'),
    },
    async ({ orgSlug, monitorSlug, name, status, schedule, timezone }) => {
      try {
        const updateInput: Parameters<typeof client.updateMonitor>[2] = {};
        if (name) updateInput.name = name;
        if (status) updateInput.status = status;
        if (schedule || timezone) {
          updateInput.config = {};
          if (schedule) updateInput.config.schedule = schedule;
          if (timezone) updateInput.config.timezone = timezone;
        }

        const monitor = await client.updateMonitor(orgSlug, monitorSlug, updateInput);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: 'Monitor updated', monitor },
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
    'sentry_delete_monitor',
    `Delete a monitor.

Args:
  - orgSlug: The organization slug
  - monitorSlug: The monitor slug to delete

Returns confirmation of deletion.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      monitorSlug: z.string().describe('Monitor slug'),
    },
    async ({ orgSlug, monitorSlug }) => {
      try {
        await client.deleteMonitor(orgSlug, monitorSlug);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: `Monitor ${monitorSlug} deleted` },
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
    'sentry_list_monitor_checkins',
    `List check-ins for a monitor.

Args:
  - orgSlug: The organization slug
  - monitorSlug: The monitor slug
  - cursor: Pagination cursor (optional)

Returns a paginated list of check-ins.`,
    {
      orgSlug: z.string().describe('Organization slug'),
      monitorSlug: z.string().describe('Monitor slug'),
      cursor: z.string().optional().describe('Pagination cursor'),
    },
    async ({ orgSlug, monitorSlug, cursor }) => {
      try {
        const result = await client.listMonitorCheckIns(orgSlug, monitorSlug, { cursor });
        return formatResponse(result, 'json', 'checkins');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
