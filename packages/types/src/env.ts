import type {
  DurableObjectNamespace,
  Fetcher,
  RateLimit,
  D1Database,
  KVNamespace,
  SendEmail,
} from "@cloudflare/workers-types";

/**
 * Base environment variables shared across all workers
 */
export interface BaseEnv {
  ENABLE_JOIN_RATE_LIMIT?: string;
  ENVIRONMENT?: string;
}

/**
 * Environment for the dispatch worker
 */
export interface DispatchWorkerEnv extends BaseEnv {
  ASSETS: Fetcher;
  ROOM_WORKER: Fetcher;
  AUTH_WORKER: Fetcher;
  STATS_WORKER: Fetcher;
  WHEEL_WORKER: Fetcher;
  STANDUP_WORKER: Fetcher;
  RETRO_WORKER: Fetcher;
}

/**
 * Environment for the room worker
 */
export interface RoomWorkerEnv extends BaseEnv {
  OAUTH_KV?: KVNamespace;
  JOIN_RATE_LIMITER: RateLimit;
  FEEDBACK_RATE_LIMITER: RateLimit;
  OAUTH_RATE_LIMITER: RateLimit;
  PLANNING_ROOM: DurableObjectNamespace;
  TOKEN_ENCRYPTION_SECRET: string;
  JIRA_OAUTH_CLIENT_ID?: string;
  JIRA_OAUTH_CLIENT_SECRET?: string;
  JIRA_OAUTH_REDIRECT_URI?: string;
  LINEAR_OAUTH_CLIENT_ID?: string;
  LINEAR_OAUTH_CLIENT_SECRET?: string;
  LINEAR_OAUTH_REDIRECT_URI?: string;
  GITHUB_OAUTH_CLIENT_ID?: string;
  GITHUB_OAUTH_CLIENT_SECRET?: string;
  GITHUB_OAUTH_REDIRECT_URI?: string;
  FEEDBACK_GITHUB_TOKEN?: string;
  POLYCHAT_API_TOKEN?: string;
  STATS_WORKER: Fetcher;
  AUTH_WORKER: Fetcher;
  STATS_INGEST_TOKEN?: string;
  INTERNAL_API_SECRET?: string;
  MCP_ORIGIN?: string;
}

/**
 * Environment for the auth worker
 */
export interface AuthWorkerEnv extends BaseEnv {
  DB: D1Database;
  TOKEN_ENCRYPTION_SECRET: string;
  INTERNAL_API_SECRET?: string;
  ENABLE_MAGIC_LINK_RATE_LIMIT?: string;
  MAGIC_LINK_RATE_LIMITER: RateLimit;
  VERIFICATION_RATE_LIMITER: RateLimit;
  IP_RATE_LIMITER: RateLimit;
  JIRA_OAUTH_CLIENT_ID?: string;
  JIRA_OAUTH_CLIENT_SECRET?: string;
  JIRA_OAUTH_REDIRECT_URI?: string;
  LINEAR_OAUTH_CLIENT_ID?: string;
  LINEAR_OAUTH_CLIENT_SECRET?: string;
  LINEAR_OAUTH_REDIRECT_URI?: string;
  GITHUB_OAUTH_CLIENT_ID?: string;
  GITHUB_OAUTH_CLIENT_SECRET?: string;
  GITHUB_OAUTH_REDIRECT_URI?: string;
  SEND_EMAIL: SendEmail;
}

/**
 * Environment for the stats worker
 */
export interface StatsWorkerEnv extends BaseEnv {
  DB: D1Database;
  STATS_INGEST_TOKEN: string;
}

/**
 * Environment for the wheel worker
 */
export interface WheelWorkerEnv extends BaseEnv {
  WHEEL_ROOM: DurableObjectNamespace;
  TOKEN_ENCRYPTION_SECRET: string;
  ENABLE_WHEEL_RATE_LIMIT?: string;
  WHEEL_CREATE_RATE_LIMITER: RateLimit;
  WHEEL_JOIN_RATE_LIMITER: RateLimit;
  WHEEL_IP_RATE_LIMITER: RateLimit;
  AUTH_WORKER?: Fetcher;
  STATS_WORKER?: Fetcher;
}

/**
 * Environment for the standup worker
 */
export interface StandupWorkerEnv extends BaseEnv {
  STANDUP_ROOM: DurableObjectNamespace;
  TOKEN_ENCRYPTION_SECRET: string;
  ENABLE_STANDUP_RATE_LIMIT?: string;
  STANDUP_CREATE_RATE_LIMITER: RateLimit;
  STANDUP_JOIN_RATE_LIMITER: RateLimit;
  STANDUP_IP_RATE_LIMITER: RateLimit;
  AUTH_WORKER?: Fetcher;
  STATS_WORKER?: Fetcher;
}

/**
 * Environment for the retro worker
 */
export interface RetroWorkerEnv extends BaseEnv {
  RETRO_ROOM: DurableObjectNamespace;
  TOKEN_ENCRYPTION_SECRET: string;
  ENABLE_RETRO_RATE_LIMIT?: string;
  RETRO_CREATE_RATE_LIMITER: RateLimit;
  RETRO_JOIN_RATE_LIMITER: RateLimit;
  RETRO_IP_RATE_LIMITER: RateLimit;
  AUTH_WORKER?: Fetcher;
  STATS_WORKER?: Fetcher;
}
