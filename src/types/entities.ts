/**
 * Sentry Entity Types
 *
 * Standard data structures for Sentry API entities.
 */

// =============================================================================
// Pagination
// =============================================================================

export interface PaginationParams {
  /** Number of items to return */
  limit?: number;
  /** Cursor for pagination */
  cursor?: string;
}

export interface PaginatedResponse<T> {
  /** Array of items */
  items: T[];
  /** Number of items in this response */
  count: number;
  /** Whether more items are available */
  hasMore: boolean;
  /** Cursor for next page */
  nextCursor?: string;
}

// =============================================================================
// Response Format
// =============================================================================

export type ResponseFormat = 'json' | 'markdown';

// =============================================================================
// Organization
// =============================================================================

export interface Organization {
  id: string;
  slug: string;
  name: string;
  dateCreated: string;
  isEarlyAdopter: boolean;
  require2FA: boolean;
  requireEmailVerification: boolean;
  avatar: Avatar;
  features: string[];
  status?: {
    id: string;
    name: string;
  };
}

export interface OrganizationDetails extends Organization {
  experiments?: Record<string, unknown>;
  quota?: Record<string, unknown>;
  isDefault?: boolean;
  defaultRole?: string;
  availableRoles?: Array<{ id: string; name: string }>;
  openMembership?: boolean;
  allowSharedIssues?: boolean;
  enhancedPrivacy?: boolean;
  dataScrubber?: boolean;
  dataScrubberDefaults?: boolean;
  sensitiveFields?: string[];
  safeFields?: string[];
  scrubIPAddresses?: boolean;
  scrapeJavaScript?: boolean;
  trustedRelays?: string[];
  access?: string[];
  pendingAccessRequests?: number;
  onboardingTasks?: Array<{
    task: string;
    status: string;
  }>;
}

export interface Avatar {
  avatarType: string;
  avatarUuid?: string;
}

// =============================================================================
// Project
// =============================================================================

export interface Project {
  id: string;
  slug: string;
  name: string;
  platform?: string;
  dateCreated: string;
  isBookmarked: boolean;
  isMember: boolean;
  features: string[];
  firstEvent?: string;
  firstTransactionEvent?: boolean;
  access?: string[];
  hasAccess: boolean;
  hasMinifiedStackTrace?: boolean;
  hasMonitors?: boolean;
  hasProfiles?: boolean;
  hasReplays?: boolean;
  hasSessions?: boolean;
  isInternal?: boolean;
  team?: Team;
  teams?: Team[];
  organization?: Organization;
  color?: string;
  avatar?: Avatar;
}

export interface ProjectDetails extends Project {
  latestRelease?: Release;
  options?: Record<string, unknown>;
  digestsMinDelay?: number;
  digestsMaxDelay?: number;
  subjectPrefix?: string;
  subjectTemplate?: string;
  securityToken?: string;
  securityTokenHeader?: string;
  verifySSL?: boolean;
  scrubIPAddresses?: boolean;
  scrapeJavaScript?: boolean;
  groupingConfig?: string;
  groupingEnhancements?: string;
  groupingEnhancementsBase?: string;
  fingerprintingRules?: string;
  secondaryGroupingConfig?: string;
  secondaryGroupingExpiry?: number;
  storeCrashReports?: number;
  relayPiiConfig?: string;
  builtinSymbolSources?: string[];
  symbolSources?: string;
  processingIssues?: number;
  plugins?: Array<{
    id: string;
    name: string;
    slug: string;
    enabled: boolean;
  }>;
}

export interface ProjectCreateInput {
  name: string;
  slug?: string;
  platform?: string;
  defaultRules?: boolean;
}

export interface ProjectUpdateInput {
  name?: string;
  slug?: string;
  platform?: string;
  isBookmarked?: boolean;
  digestsMinDelay?: number;
  digestsMaxDelay?: number;
  subjectPrefix?: string;
  subjectTemplate?: string;
  resolveAge?: number;
}

// =============================================================================
// Team
// =============================================================================

export interface Team {
  id: string;
  slug: string;
  name: string;
  dateCreated: string;
  isMember: boolean;
  teamRole?: string;
  flags?: Record<string, boolean>;
  access?: string[];
  hasAccess: boolean;
  isPending: boolean;
  memberCount: number;
  avatar?: Avatar;
  orgRole?: string;
}

export interface TeamDetails extends Team {
  projects?: Project[];
  externalTeams?: Array<{
    externalId: string;
    externalName: string;
    integrationId: string;
    provider: string;
  }>;
}

export interface TeamCreateInput {
  name: string;
  slug?: string;
}

export interface TeamUpdateInput {
  name?: string;
  slug?: string;
}

// =============================================================================
// Issue
// =============================================================================

export interface Issue {
  id: string;
  shareId?: string;
  shortId: string;
  title: string;
  culprit?: string;
  permalink: string;
  logger?: string;
  level: string;
  status: IssueStatus;
  statusDetails?: Record<string, unknown>;
  isPublic: boolean;
  platform?: string;
  project: {
    id: string;
    name: string;
    slug: string;
    platform?: string;
  };
  type: string;
  metadata: {
    value?: string;
    type?: string;
    filename?: string;
    function?: string;
    title?: string;
  };
  numComments: number;
  assignedTo?: {
    type: string;
    id: string;
    name: string;
    email?: string;
  };
  isBookmarked: boolean;
  isSubscribed: boolean;
  subscriptionDetails?: {
    reason?: string;
  };
  hasSeen: boolean;
  annotations: string[];
  firstSeen: string;
  lastSeen: string;
  count: string;
  userCount: number;
  stats?: {
    '24h'?: Array<[number, number]>;
    '30d'?: Array<[number, number]>;
  };
}

export interface IssueDetails extends Issue {
  activity?: Array<{
    id: string;
    type: string;
    data: Record<string, unknown>;
    user?: User;
    dateCreated: string;
  }>;
  seenBy?: User[];
  participants?: User[];
  pluginActions?: Array<{
    id: string;
    name: string;
  }>;
  pluginContexts?: string[];
  pluginIssues?: Array<{
    id: string;
    plugin: {
      id: string;
      name: string;
      slug: string;
    };
    context?: Record<string, unknown>;
  }>;
  userReportCount?: number;
  tags?: Array<{
    key: string;
    name: string;
    totalValues?: number;
  }>;
  firstRelease?: Release;
  lastRelease?: Release;
}

export type IssueStatus = 'resolved' | 'unresolved' | 'ignored' | 'muted';

export interface IssueUpdateInput {
  status?: IssueStatus;
  assignedTo?: string;
  hasSeen?: boolean;
  isBookmarked?: boolean;
  isSubscribed?: boolean;
  isPublic?: boolean;
  merge?: boolean;
}

// =============================================================================
// Event
// =============================================================================

export interface Event {
  id: string;
  eventID: string;
  groupID?: string;
  context?: Record<string, unknown>;
  contexts?: Record<string, unknown>;
  dateCreated: string;
  dateReceived: string;
  entries?: Array<{
    type: string;
    data: unknown;
  }>;
  errors?: Array<{
    type: string;
    message?: string;
    data?: unknown;
  }>;
  fingerprints?: string[];
  message?: string;
  metadata?: Record<string, unknown>;
  packages?: Record<string, string>;
  platform?: string;
  sdk?: {
    name: string;
    version: string;
  };
  size?: number;
  tags?: Array<{
    key: string;
    value: string;
  }>;
  title: string;
  type: string;
  user?: EventUser;
  location?: string;
  culprit?: string;
  crashFile?: string;
}

export interface EventUser {
  id?: string;
  email?: string;
  username?: string;
  ipAddress?: string;
  name?: string;
  data?: Record<string, unknown>;
}

// =============================================================================
// Release
// =============================================================================

export interface Release {
  id: number;
  version: string;
  shortVersion?: string;
  ref?: string;
  url?: string;
  dateReleased?: string;
  dateCreated: string;
  data?: Record<string, unknown>;
  newGroups: number;
  owner?: {
    email?: string;
    name?: string;
  };
  commitCount: number;
  lastCommit?: Commit;
  deployCount: number;
  lastDeploy?: Deploy;
  authors?: Author[];
  projects: Array<{
    id: number;
    slug: string;
    name: string;
    newGroups: number;
    platform?: string;
    platforms?: string[];
  }>;
  firstEvent?: string;
  lastEvent?: string;
  currentProjectMeta?: {
    firstReleaseVersion?: string;
    lastReleaseVersion?: string;
    sessionsLowerBound?: string;
    sessionsUpperBound?: string;
  };
  adoptionStages?: Array<{
    stage: string;
    unadopted?: string;
    adopted?: string;
    replaced?: string;
  }>;
}

export interface ReleaseCreateInput {
  version: string;
  ref?: string;
  url?: string;
  projects: string[];
  dateReleased?: string;
  commits?: Array<{
    id: string;
    repository?: string;
    message?: string;
    patchSet?: Array<{
      path: string;
      type: 'A' | 'M' | 'D';
    }>;
    authorName?: string;
    authorEmail?: string;
    timestamp?: string;
  }>;
}

export interface ReleaseUpdateInput {
  ref?: string;
  url?: string;
  dateReleased?: string;
  commits?: Array<{
    id: string;
    repository?: string;
    message?: string;
    authorName?: string;
    authorEmail?: string;
    timestamp?: string;
  }>;
}

// =============================================================================
// Deploy
// =============================================================================

export interface Deploy {
  id: string;
  environment: string;
  dateStarted?: string;
  dateFinished?: string;
  name?: string;
  url?: string;
}

export interface DeployCreateInput {
  environment: string;
  dateStarted?: string;
  dateFinished?: string;
  name?: string;
  url?: string;
}

// =============================================================================
// Commit
// =============================================================================

export interface Commit {
  id: string;
  message?: string;
  dateCreated: string;
  repository?: {
    id: string;
    name: string;
  };
  author?: Author;
}

export interface Author {
  id?: string;
  email: string;
  name?: string;
}

// =============================================================================
// User / Member
// =============================================================================

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  avatarUrl?: string;
  isActive: boolean;
  hasPasswordAuth: boolean;
  isManaged: boolean;
  dateJoined: string;
  lastLogin: string;
  has2fa: boolean;
  lastActive: string;
  isSuperuser: boolean;
  isStaff: boolean;
  experiments?: Record<string, unknown>;
  emails?: Array<{
    id: string;
    email: string;
    is_verified: boolean;
  }>;
  avatar?: Avatar;
}

export interface Member {
  id: string;
  email: string;
  name: string;
  user?: User;
  role: string;
  roleName: string;
  pending: boolean;
  expired: boolean;
  flags: {
    'sso:linked': boolean;
    'sso:invalid': boolean;
    'member-limit:restricted': boolean;
  };
  dateCreated: string;
  inviteStatus: string;
  inviterName?: string;
  teams: string[];
  teamRoles: Array<{
    teamSlug: string;
    role?: string;
  }>;
  orgRole: string;
}

// =============================================================================
// Alert Rule
// =============================================================================

export interface AlertRule {
  id: string;
  name: string;
  environment?: string;
  actionMatch: 'all' | 'any' | 'none';
  filterMatch?: 'all' | 'any' | 'none';
  conditions: AlertCondition[];
  actions: AlertAction[];
  filters?: AlertFilter[];
  frequency: number;
  dateCreated: string;
  dateModified?: string;
  createdBy?: User;
  owner?: string;
  snooze?: boolean;
  status?: string;
}

export interface AlertCondition {
  id: string;
  name?: string;
  interval?: string;
  value?: number;
}

export interface AlertAction {
  id: string;
  name?: string;
  targetType?: string;
  targetIdentifier?: string;
}

export interface AlertFilter {
  id: string;
  name?: string;
  value?: string;
}

export interface AlertRuleCreateInput {
  name: string;
  environment?: string;
  actionMatch: 'all' | 'any' | 'none';
  filterMatch?: 'all' | 'any' | 'none';
  conditions: AlertCondition[];
  actions: AlertAction[];
  filters?: AlertFilter[];
  frequency?: number;
  owner?: string;
}

// =============================================================================
// Monitor (Crons)
// =============================================================================

export interface Monitor {
  id: string;
  slug: string;
  name: string;
  status: MonitorStatus;
  type: string;
  config: {
    schedule_type: 'crontab' | 'interval';
    schedule: string | [number, string];
    checkin_margin?: number;
    max_runtime?: number;
    timezone?: string;
    failure_issue_threshold?: number;
    recovery_threshold?: number;
  };
  dateCreated: string;
  project: {
    id: string;
    slug: string;
    name: string;
  };
  environments?: Array<{
    name: string;
    status: string;
    lastCheckin?: string;
    nextCheckinLatest?: string;
  }>;
  nextCheckIn?: string;
  lastCheckIn?: string;
}

export type MonitorStatus = 'active' | 'disabled' | 'pending_deletion';

export interface MonitorCreateInput {
  name: string;
  slug?: string;
  type: 'cron_job';
  config: {
    schedule_type: 'crontab' | 'interval';
    schedule: string | [number, string];
    checkin_margin?: number;
    max_runtime?: number;
    timezone?: string;
    failure_issue_threshold?: number;
    recovery_threshold?: number;
  };
}

export interface MonitorUpdateInput {
  name?: string;
  slug?: string;
  status?: MonitorStatus;
  config?: {
    schedule_type?: 'crontab' | 'interval';
    schedule?: string | [number, string];
    checkin_margin?: number;
    max_runtime?: number;
    timezone?: string;
    failure_issue_threshold?: number;
    recovery_threshold?: number;
  };
}

export interface CheckIn {
  id: string;
  status: 'ok' | 'error' | 'in_progress' | 'missed' | 'timeout';
  duration?: number;
  dateCreated: string;
  attachmentId?: string;
  expectedTime?: string;
  monitorConfig?: Record<string, unknown>;
  environment?: string;
}

// =============================================================================
// Saved Query (Discover)
// =============================================================================

export interface SavedQuery {
  id: string;
  name: string;
  query: string;
  fields: string[];
  widths?: string[];
  orderby?: string;
  environment?: string[];
  projects?: number[];
  range?: string;
  start?: string;
  end?: string;
  dateCreated: string;
  dateUpdated: string;
  createdBy?: User;
  version: number;
}

export interface SavedQueryCreateInput {
  name: string;
  query: string;
  fields: string[];
  widths?: string[];
  orderby?: string;
  environment?: string[];
  projects?: number[];
  range?: string;
  start?: string;
  end?: string;
  version?: number;
}

// =============================================================================
// Client Key (DSN)
// =============================================================================

export interface ClientKey {
  id: string;
  name: string;
  label?: string;
  public: string;
  secret: string;
  projectId: number;
  isActive: boolean;
  rateLimit?: {
    window: number;
    count: number;
  };
  dsn: {
    secret: string;
    public: string;
    csp: string;
    security: string;
    minidump: string;
    unreal: string;
    cdn: string;
  };
  browserSdkVersion?: string;
  browserSdk?: {
    choices?: Array<[string, string]>;
  };
  dateCreated: string;
}

export interface ClientKeyCreateInput {
  name: string;
  rateLimit?: {
    window: number;
    count: number;
  };
}

// =============================================================================
// Repository
// =============================================================================

export interface Repository {
  id: string;
  name: string;
  url?: string;
  provider: {
    id: string;
    name: string;
  };
  status: string;
  dateCreated: string;
  integrationId?: string;
  externalSlug?: string;
}

// =============================================================================
// Integration
// =============================================================================

export interface Integration {
  id: string;
  name: string;
  icon?: string;
  domainName?: string;
  accountType?: string;
  scopes?: string[];
  status: string;
  provider: {
    key: string;
    slug: string;
    name: string;
    canAdd: boolean;
    canDisable: boolean;
    features: string[];
    aspects: Record<string, unknown>;
  };
  configOrganization?: unknown[];
  configData?: Record<string, unknown>;
  externalId?: string;
  organizationId?: number;
  organizationIntegrationStatus?: string;
  gracePeriodEnd?: string;
}

// =============================================================================
// Stats
// =============================================================================

export interface Stats {
  start: string;
  end: string;
  intervals: string[];
  groups: Array<{
    by: Record<string, string>;
    totals: Record<string, number>;
    series: Record<string, number[]>;
  }>;
}

// =============================================================================
// User Feedback
// =============================================================================

export interface UserFeedback {
  id: string;
  eventID: string;
  name: string;
  email: string;
  comments: string;
  dateCreated: string;
  user?: EventUser;
  issue?: {
    id: string;
    shortId: string;
  };
}

// =============================================================================
// Tag
// =============================================================================

export interface Tag {
  key: string;
  name: string;
  totalValues?: number;
}

export interface TagValue {
  key: string;
  name: string;
  value: string;
  count: number;
  lastSeen: string;
  firstSeen: string;
}
