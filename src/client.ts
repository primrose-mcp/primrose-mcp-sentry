/**
 * Sentry API Client
 *
 * This file handles all HTTP communication with the Sentry API.
 *
 * MULTI-TENANT: This client receives credentials per-request via TenantCredentials,
 * allowing a single server to serve multiple tenants with different auth tokens.
 */

import type {
  CheckIn,
  ClientKey,
  ClientKeyCreateInput,
  Commit,
  Deploy,
  DeployCreateInput,
  Event,
  Integration,
  Issue,
  IssueDetails,
  IssueUpdateInput,
  Member,
  Monitor,
  MonitorCreateInput,
  MonitorUpdateInput,
  Organization,
  OrganizationDetails,
  PaginatedResponse,
  PaginationParams,
  Project,
  ProjectCreateInput,
  ProjectDetails,
  ProjectUpdateInput,
  Release,
  ReleaseCreateInput,
  ReleaseUpdateInput,
  Repository,
  SavedQuery,
  SavedQueryCreateInput,
  Stats,
  Team,
  TeamCreateInput,
  TeamDetails,
  TeamUpdateInput,
  UserFeedback,
} from './types/entities.js';
import type { TenantCredentials } from './types/env.js';
import { AuthenticationError, SentryApiError, RateLimitError } from './utils/errors.js';

// =============================================================================
// Configuration
// =============================================================================

const API_BASE_URL = 'https://sentry.io/api/0';

// =============================================================================
// Sentry Client Interface
// =============================================================================

export interface SentryClient {
  // Connection
  testConnection(): Promise<{ connected: boolean; message: string }>;

  // Organizations
  listOrganizations(): Promise<Organization[]>;
  getOrganization(orgSlug: string): Promise<OrganizationDetails>;
  getOrganizationStats(
    orgSlug: string,
    stat: string,
    since?: number,
    until?: number
  ): Promise<Stats>;

  // Projects
  listProjects(orgSlug: string): Promise<Project[]>;
  getProject(orgSlug: string, projectSlug: string): Promise<ProjectDetails>;
  createProject(
    orgSlug: string,
    teamSlug: string,
    input: ProjectCreateInput
  ): Promise<Project>;
  updateProject(
    orgSlug: string,
    projectSlug: string,
    input: ProjectUpdateInput
  ): Promise<Project>;
  deleteProject(orgSlug: string, projectSlug: string): Promise<void>;

  // Teams
  listTeams(orgSlug: string): Promise<Team[]>;
  getTeam(orgSlug: string, teamSlug: string): Promise<TeamDetails>;
  createTeam(orgSlug: string, input: TeamCreateInput): Promise<Team>;
  updateTeam(orgSlug: string, teamSlug: string, input: TeamUpdateInput): Promise<Team>;
  deleteTeam(orgSlug: string, teamSlug: string): Promise<void>;
  listTeamProjects(orgSlug: string, teamSlug: string): Promise<Project[]>;

  // Issues
  listIssues(
    orgSlug: string,
    params?: { projectSlug?: string; query?: string; status?: string; cursor?: string }
  ): Promise<PaginatedResponse<Issue>>;
  getIssue(issueId: string): Promise<IssueDetails>;
  updateIssue(issueId: string, input: IssueUpdateInput): Promise<Issue>;
  deleteIssue(issueId: string): Promise<void>;
  bulkUpdateIssues(
    orgSlug: string,
    issueIds: string[],
    input: IssueUpdateInput
  ): Promise<{ updated: number }>;

  // Events
  listProjectEvents(
    orgSlug: string,
    projectSlug: string,
    params?: PaginationParams
  ): Promise<PaginatedResponse<Event>>;
  getEvent(orgSlug: string, projectSlug: string, eventId: string): Promise<Event>;
  listIssueEvents(issueId: string, params?: PaginationParams): Promise<PaginatedResponse<Event>>;
  getLatestEvent(issueId: string): Promise<Event>;

  // Releases
  listReleases(orgSlug: string, projectSlug?: string): Promise<Release[]>;
  getRelease(orgSlug: string, version: string): Promise<Release>;
  createRelease(orgSlug: string, input: ReleaseCreateInput): Promise<Release>;
  updateRelease(orgSlug: string, version: string, input: ReleaseUpdateInput): Promise<Release>;
  deleteRelease(orgSlug: string, version: string): Promise<void>;
  listDeploys(orgSlug: string, version: string): Promise<Deploy[]>;
  createDeploy(orgSlug: string, version: string, input: DeployCreateInput): Promise<Deploy>;
  listReleaseCommits(orgSlug: string, version: string): Promise<Commit[]>;

  // Members
  listMembers(orgSlug: string): Promise<Member[]>;
  getMember(orgSlug: string, memberId: string): Promise<Member>;
  deleteMember(orgSlug: string, memberId: string): Promise<void>;

  // Client Keys (DSN)
  listClientKeys(orgSlug: string, projectSlug: string): Promise<ClientKey[]>;
  createClientKey(
    orgSlug: string,
    projectSlug: string,
    input: ClientKeyCreateInput
  ): Promise<ClientKey>;
  deleteClientKey(orgSlug: string, projectSlug: string, keyId: string): Promise<void>;

  // Monitors (Crons)
  listMonitors(orgSlug: string): Promise<Monitor[]>;
  getMonitor(orgSlug: string, monitorSlug: string): Promise<Monitor>;
  createMonitor(orgSlug: string, projectSlug: string, input: MonitorCreateInput): Promise<Monitor>;
  updateMonitor(orgSlug: string, monitorSlug: string, input: MonitorUpdateInput): Promise<Monitor>;
  deleteMonitor(orgSlug: string, monitorSlug: string): Promise<void>;
  listMonitorCheckIns(
    orgSlug: string,
    monitorSlug: string,
    params?: PaginationParams
  ): Promise<PaginatedResponse<CheckIn>>;

  // Saved Queries (Discover)
  listSavedQueries(orgSlug: string): Promise<SavedQuery[]>;
  getSavedQuery(orgSlug: string, queryId: string): Promise<SavedQuery>;
  createSavedQuery(orgSlug: string, input: SavedQueryCreateInput): Promise<SavedQuery>;
  deleteSavedQuery(orgSlug: string, queryId: string): Promise<void>;

  // Repositories
  listRepositories(orgSlug: string): Promise<Repository[]>;

  // Integrations
  listIntegrations(orgSlug: string): Promise<Integration[]>;

  // User Feedback
  listUserFeedback(orgSlug: string, projectSlug: string): Promise<UserFeedback[]>;

  // Project Stats
  getProjectStats(
    orgSlug: string,
    projectSlug: string,
    stat?: string,
    since?: number,
    until?: number
  ): Promise<Array<[number, number]>>;
}

// =============================================================================
// Sentry Client Implementation
// =============================================================================

class SentryClientImpl implements SentryClient {
  private credentials: TenantCredentials;
  private baseUrl: string;

  constructor(credentials: TenantCredentials) {
    this.credentials = credentials;
    this.baseUrl = credentials.baseUrl || API_BASE_URL;
  }

  // ===========================================================================
  // HTTP Request Helper
  // ===========================================================================

  private getAuthHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.credentials.authToken}`,
      'Content-Type': 'application/json',
    };
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...(options.headers || {}),
      },
    });

    // Handle rate limiting
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      throw new RateLimitError(
        'Rate limit exceeded',
        retryAfter ? Number.parseInt(retryAfter, 10) : 60
      );
    }

    // Handle authentication errors
    if (response.status === 401 || response.status === 403) {
      throw new AuthenticationError('Authentication failed. Check your Sentry auth token.');
    }

    // Handle other errors
    if (!response.ok) {
      const errorBody = await response.text();
      let message = `API error: ${response.status}`;
      try {
        const errorJson = JSON.parse(errorBody);
        message = errorJson.detail || errorJson.message || errorJson.error || message;
      } catch {
        // Use default message
      }
      throw new SentryApiError(message, response.status);
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  }

  private async requestWithPagination<T>(
    endpoint: string,
    params?: PaginationParams
  ): Promise<PaginatedResponse<T>> {
    const queryParams = new URLSearchParams();
    if (params?.cursor) queryParams.set('cursor', params.cursor);

    const url = queryParams.toString() ? `${endpoint}?${queryParams}` : endpoint;

    const response = await fetch(`${this.baseUrl}${url}`, {
      headers: this.getAuthHeaders(),
    });

    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      throw new RateLimitError(
        'Rate limit exceeded',
        retryAfter ? Number.parseInt(retryAfter, 10) : 60
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw new AuthenticationError('Authentication failed. Check your Sentry auth token.');
    }

    if (!response.ok) {
      const errorBody = await response.text();
      let message = `API error: ${response.status}`;
      try {
        const errorJson = JSON.parse(errorBody);
        message = errorJson.detail || errorJson.message || message;
      } catch {
        // Use default message
      }
      throw new SentryApiError(message, response.status);
    }

    const items = (await response.json()) as T[];

    // Parse Link header for pagination
    const linkHeader = response.headers.get('Link');
    let nextCursor: string | undefined;
    let hasMore = false;

    if (linkHeader) {
      const nextMatch = linkHeader.match(/<[^>]+\?cursor=([^&>]+)[^>]*>;\s*rel="next";\s*results="true"/);
      if (nextMatch) {
        nextCursor = nextMatch[1];
        hasMore = true;
      }
    }

    return {
      items,
      count: items.length,
      hasMore,
      nextCursor,
    };
  }

  // ===========================================================================
  // Connection
  // ===========================================================================

  async testConnection(): Promise<{ connected: boolean; message: string }> {
    try {
      const orgs = await this.listOrganizations();
      return {
        connected: true,
        message: `Successfully connected to Sentry. Found ${orgs.length} organization(s).`,
      };
    } catch (error) {
      return {
        connected: false,
        message: error instanceof Error ? error.message : 'Connection failed',
      };
    }
  }

  // ===========================================================================
  // Organizations
  // ===========================================================================

  async listOrganizations(): Promise<Organization[]> {
    return this.request<Organization[]>('/organizations/');
  }

  async getOrganization(orgSlug: string): Promise<OrganizationDetails> {
    return this.request<OrganizationDetails>(`/organizations/${orgSlug}/`);
  }

  async getOrganizationStats(
    orgSlug: string,
    stat: string,
    since?: number,
    until?: number
  ): Promise<Stats> {
    const queryParams = new URLSearchParams({ stat });
    if (since) queryParams.set('since', String(since));
    if (until) queryParams.set('until', String(until));
    return this.request<Stats>(`/organizations/${orgSlug}/stats_v2/?${queryParams}`);
  }

  // ===========================================================================
  // Projects
  // ===========================================================================

  async listProjects(orgSlug: string): Promise<Project[]> {
    return this.request<Project[]>(`/organizations/${orgSlug}/projects/`);
  }

  async getProject(orgSlug: string, projectSlug: string): Promise<ProjectDetails> {
    return this.request<ProjectDetails>(`/projects/${orgSlug}/${projectSlug}/`);
  }

  async createProject(
    orgSlug: string,
    teamSlug: string,
    input: ProjectCreateInput
  ): Promise<Project> {
    return this.request<Project>(`/teams/${orgSlug}/${teamSlug}/projects/`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async updateProject(
    orgSlug: string,
    projectSlug: string,
    input: ProjectUpdateInput
  ): Promise<Project> {
    return this.request<Project>(`/projects/${orgSlug}/${projectSlug}/`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }

  async deleteProject(orgSlug: string, projectSlug: string): Promise<void> {
    await this.request<void>(`/projects/${orgSlug}/${projectSlug}/`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Teams
  // ===========================================================================

  async listTeams(orgSlug: string): Promise<Team[]> {
    return this.request<Team[]>(`/organizations/${orgSlug}/teams/`);
  }

  async getTeam(orgSlug: string, teamSlug: string): Promise<TeamDetails> {
    return this.request<TeamDetails>(`/teams/${orgSlug}/${teamSlug}/`);
  }

  async createTeam(orgSlug: string, input: TeamCreateInput): Promise<Team> {
    return this.request<Team>(`/organizations/${orgSlug}/teams/`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async updateTeam(orgSlug: string, teamSlug: string, input: TeamUpdateInput): Promise<Team> {
    return this.request<Team>(`/teams/${orgSlug}/${teamSlug}/`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }

  async deleteTeam(orgSlug: string, teamSlug: string): Promise<void> {
    await this.request<void>(`/teams/${orgSlug}/${teamSlug}/`, {
      method: 'DELETE',
    });
  }

  async listTeamProjects(orgSlug: string, teamSlug: string): Promise<Project[]> {
    return this.request<Project[]>(`/teams/${orgSlug}/${teamSlug}/projects/`);
  }

  // ===========================================================================
  // Issues
  // ===========================================================================

  async listIssues(
    orgSlug: string,
    params?: { projectSlug?: string; query?: string; status?: string; cursor?: string }
  ): Promise<PaginatedResponse<Issue>> {
    const queryParams = new URLSearchParams();
    if (params?.query) queryParams.set('query', params.query);
    if (params?.projectSlug) queryParams.set('project', params.projectSlug);
    if (params?.cursor) queryParams.set('cursor', params.cursor);

    const endpoint = `/organizations/${orgSlug}/issues/?${queryParams}`;
    return this.requestWithPagination<Issue>(endpoint.split('?')[0] + '?' + queryParams.toString());
  }

  async getIssue(issueId: string): Promise<IssueDetails> {
    return this.request<IssueDetails>(`/issues/${issueId}/`);
  }

  async updateIssue(issueId: string, input: IssueUpdateInput): Promise<Issue> {
    return this.request<Issue>(`/issues/${issueId}/`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }

  async deleteIssue(issueId: string): Promise<void> {
    await this.request<void>(`/issues/${issueId}/`, {
      method: 'DELETE',
    });
  }

  async bulkUpdateIssues(
    orgSlug: string,
    issueIds: string[],
    input: IssueUpdateInput
  ): Promise<{ updated: number }> {
    const queryParams = new URLSearchParams();
    issueIds.forEach((id) => queryParams.append('id', id));

    return this.request<{ updated: number }>(`/organizations/${orgSlug}/issues/?${queryParams}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }

  // ===========================================================================
  // Events
  // ===========================================================================

  async listProjectEvents(
    orgSlug: string,
    projectSlug: string,
    params?: PaginationParams
  ): Promise<PaginatedResponse<Event>> {
    return this.requestWithPagination<Event>(
      `/projects/${orgSlug}/${projectSlug}/events/`,
      params
    );
  }

  async getEvent(orgSlug: string, projectSlug: string, eventId: string): Promise<Event> {
    return this.request<Event>(`/projects/${orgSlug}/${projectSlug}/events/${eventId}/`);
  }

  async listIssueEvents(
    issueId: string,
    params?: PaginationParams
  ): Promise<PaginatedResponse<Event>> {
    return this.requestWithPagination<Event>(`/issues/${issueId}/events/`, params);
  }

  async getLatestEvent(issueId: string): Promise<Event> {
    return this.request<Event>(`/issues/${issueId}/events/latest/`);
  }

  // ===========================================================================
  // Releases
  // ===========================================================================

  async listReleases(orgSlug: string, projectSlug?: string): Promise<Release[]> {
    const queryParams = new URLSearchParams();
    if (projectSlug) queryParams.set('project', projectSlug);
    const query = queryParams.toString();
    return this.request<Release[]>(
      `/organizations/${orgSlug}/releases/${query ? '?' + query : ''}`
    );
  }

  async getRelease(orgSlug: string, version: string): Promise<Release> {
    return this.request<Release>(`/organizations/${orgSlug}/releases/${encodeURIComponent(version)}/`);
  }

  async createRelease(orgSlug: string, input: ReleaseCreateInput): Promise<Release> {
    return this.request<Release>(`/organizations/${orgSlug}/releases/`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async updateRelease(
    orgSlug: string,
    version: string,
    input: ReleaseUpdateInput
  ): Promise<Release> {
    return this.request<Release>(`/organizations/${orgSlug}/releases/${encodeURIComponent(version)}/`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }

  async deleteRelease(orgSlug: string, version: string): Promise<void> {
    await this.request<void>(`/organizations/${orgSlug}/releases/${encodeURIComponent(version)}/`, {
      method: 'DELETE',
    });
  }

  async listDeploys(orgSlug: string, version: string): Promise<Deploy[]> {
    return this.request<Deploy[]>(
      `/organizations/${orgSlug}/releases/${encodeURIComponent(version)}/deploys/`
    );
  }

  async createDeploy(
    orgSlug: string,
    version: string,
    input: DeployCreateInput
  ): Promise<Deploy> {
    return this.request<Deploy>(
      `/organizations/${orgSlug}/releases/${encodeURIComponent(version)}/deploys/`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
  }

  async listReleaseCommits(orgSlug: string, version: string): Promise<Commit[]> {
    return this.request<Commit[]>(
      `/organizations/${orgSlug}/releases/${encodeURIComponent(version)}/commits/`
    );
  }

  // ===========================================================================
  // Members
  // ===========================================================================

  async listMembers(orgSlug: string): Promise<Member[]> {
    return this.request<Member[]>(`/organizations/${orgSlug}/members/`);
  }

  async getMember(orgSlug: string, memberId: string): Promise<Member> {
    return this.request<Member>(`/organizations/${orgSlug}/members/${memberId}/`);
  }

  async deleteMember(orgSlug: string, memberId: string): Promise<void> {
    await this.request<void>(`/organizations/${orgSlug}/members/${memberId}/`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Client Keys (DSN)
  // ===========================================================================

  async listClientKeys(orgSlug: string, projectSlug: string): Promise<ClientKey[]> {
    return this.request<ClientKey[]>(`/projects/${orgSlug}/${projectSlug}/keys/`);
  }

  async createClientKey(
    orgSlug: string,
    projectSlug: string,
    input: ClientKeyCreateInput
  ): Promise<ClientKey> {
    return this.request<ClientKey>(`/projects/${orgSlug}/${projectSlug}/keys/`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteClientKey(orgSlug: string, projectSlug: string, keyId: string): Promise<void> {
    await this.request<void>(`/projects/${orgSlug}/${projectSlug}/keys/${keyId}/`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Monitors (Crons)
  // ===========================================================================

  async listMonitors(orgSlug: string): Promise<Monitor[]> {
    return this.request<Monitor[]>(`/organizations/${orgSlug}/monitors/`);
  }

  async getMonitor(orgSlug: string, monitorSlug: string): Promise<Monitor> {
    return this.request<Monitor>(`/organizations/${orgSlug}/monitors/${monitorSlug}/`);
  }

  async createMonitor(
    orgSlug: string,
    projectSlug: string,
    input: MonitorCreateInput
  ): Promise<Monitor> {
    return this.request<Monitor>(`/projects/${orgSlug}/${projectSlug}/monitors/`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async updateMonitor(
    orgSlug: string,
    monitorSlug: string,
    input: MonitorUpdateInput
  ): Promise<Monitor> {
    return this.request<Monitor>(`/organizations/${orgSlug}/monitors/${monitorSlug}/`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }

  async deleteMonitor(orgSlug: string, monitorSlug: string): Promise<void> {
    await this.request<void>(`/organizations/${orgSlug}/monitors/${monitorSlug}/`, {
      method: 'DELETE',
    });
  }

  async listMonitorCheckIns(
    orgSlug: string,
    monitorSlug: string,
    params?: PaginationParams
  ): Promise<PaginatedResponse<CheckIn>> {
    return this.requestWithPagination<CheckIn>(
      `/organizations/${orgSlug}/monitors/${monitorSlug}/checkins/`,
      params
    );
  }

  // ===========================================================================
  // Saved Queries (Discover)
  // ===========================================================================

  async listSavedQueries(orgSlug: string): Promise<SavedQuery[]> {
    return this.request<SavedQuery[]>(`/organizations/${orgSlug}/discover/saved/`);
  }

  async getSavedQuery(orgSlug: string, queryId: string): Promise<SavedQuery> {
    return this.request<SavedQuery>(`/organizations/${orgSlug}/discover/saved/${queryId}/`);
  }

  async createSavedQuery(orgSlug: string, input: SavedQueryCreateInput): Promise<SavedQuery> {
    return this.request<SavedQuery>(`/organizations/${orgSlug}/discover/saved/`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteSavedQuery(orgSlug: string, queryId: string): Promise<void> {
    await this.request<void>(`/organizations/${orgSlug}/discover/saved/${queryId}/`, {
      method: 'DELETE',
    });
  }

  // ===========================================================================
  // Repositories
  // ===========================================================================

  async listRepositories(orgSlug: string): Promise<Repository[]> {
    return this.request<Repository[]>(`/organizations/${orgSlug}/repos/`);
  }

  // ===========================================================================
  // Integrations
  // ===========================================================================

  async listIntegrations(orgSlug: string): Promise<Integration[]> {
    return this.request<Integration[]>(`/organizations/${orgSlug}/integrations/`);
  }

  // ===========================================================================
  // User Feedback
  // ===========================================================================

  async listUserFeedback(orgSlug: string, projectSlug: string): Promise<UserFeedback[]> {
    return this.request<UserFeedback[]>(`/projects/${orgSlug}/${projectSlug}/user-feedback/`);
  }

  // ===========================================================================
  // Project Stats
  // ===========================================================================

  async getProjectStats(
    orgSlug: string,
    projectSlug: string,
    stat = 'received',
    since?: number,
    until?: number
  ): Promise<Array<[number, number]>> {
    const queryParams = new URLSearchParams({ stat });
    if (since) queryParams.set('since', String(since));
    if (until) queryParams.set('until', String(until));
    return this.request<Array<[number, number]>>(
      `/projects/${orgSlug}/${projectSlug}/stats/?${queryParams}`
    );
  }
}

// =============================================================================
// Factory Function
// =============================================================================

/**
 * Create a Sentry client instance with tenant-specific credentials.
 */
export function createSentryClient(credentials: TenantCredentials): SentryClient {
  return new SentryClientImpl(credentials);
}
