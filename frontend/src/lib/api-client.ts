import * as WailsAPI from '../../wailsjs/go/main/App';
import { EventsOn, EventsOff } from '../../wailsjs/runtime/runtime';

export interface HTTPRequest {
    id: string;
    method: string;
    url: string;
    protocol: string;
    headers: Record<string, string>;
    body: string;
    timestamp: string;
    client_ip: string;
    user_agent: string;
    content_type: string;
    host: string;
    path: string;
}

export interface HTTPResponse {
    id: string;
    request_id: string;
    status_code: number;
    status_text: string;
    headers: Record<string, string>;
    body: string;
    timestamp: string;
    content_type: string;
    size: number;
}

export interface ProxySession {
    id: string;
    request: HTTPRequest;
    response?: HTTPResponse;
    start_time: string;
    end_time?: string;
    duration: number;
    status: string;
}

export type InterceptType = 'request' | 'response';
export type InterceptAction = 'forward' | 'deny' | 'spoof';
export type ContentType = 'html' | 'xhr' | 'json' | 'xml' | 'yml' | 'media' | 'js' | 'css' | 'other';

export interface PendingIntercept {
    id: string;
    session_id: string;
    type: InterceptType;
    request?: HTTPRequest;
    response?: HTTPResponse;
    timestamp: string;
    auto_forwarded: boolean;
}

export interface InterceptFilters {
    enabled: boolean;
    bounds: InterceptType[];
    protocols: string[];
    contents: ContentType[];
    hosts: string[];
    methods: string[];
    path_match: string;
}

export interface RepeaterRequest {
    url: string;
    method: string;
    headers: Record<string, string>;
    body: string;
    cookies: Record<string, string>;
}

export interface ProxyConfig {
    port: number;
    listen_address: string;
    enable_ssl: boolean;
    cert_file: string;
    key_file: string;
    max_connections: number;
    buffer_size: number;
    timeout: number;
}

export interface LoggerConfig {
    enabled: boolean;
    max_sessions: number;
    auto_clear: boolean;
    clear_interval: number;
}

export interface ProxyStats {
    total_sessions: number;
    completed_sessions: number;
    pending_sessions: number;
    intercepted_sessions: number;
    denied_sessions: number;
    average_duration: number;
    is_running: boolean;
    proxy_port: number;
    proxy_address: string;
    uptime: number;
}

// ============================================================================
// PROXY API
// ============================================================================

export const ProxyAPI = {
    // Proxy control
    start: () => WailsAPI.StartProxy(),
    stop: () => WailsAPI.StopProxy(),
    isRunning: () => WailsAPI.IsProxyRunning(),

    // Configuration
    getConfig: (): Promise<ProxyConfig> => WailsAPI.GetProxyConfig(),
    updateConfig: (config: ProxyConfig) => WailsAPI.UpdateProxyConfig(config),

    // Statistics
    getStats: (): Promise<ProxyStats> => WailsAPI.GetProxyStats(),

    // Repeater
    sendRequest: (request: RepeaterRequest): Promise<ProxySession> => WailsAPI.SendRequest(request),

    // Events
    onStatusChanged: (callback: (data: { running: boolean }) => void) => {
        EventsOn('proxy:status:changed', callback);
        return () => EventsOff('proxy:status:changed');
    },

    onConfigUpdated: (callback: (config: ProxyConfig) => void) => {
        EventsOn('proxy:config:updated', callback);
        return () => EventsOff('proxy:config:updated');
    },
};

// ============================================================================
// LOGGER API
// ============================================================================

export const LoggerAPI = {
    // Logger state
    isActive: () => WailsAPI.IsLoggerActive(),
    setActive: (active: boolean) => WailsAPI.SetLoggerActive(active),

    // Configuration
    getConfig: (): Promise<LoggerConfig> => WailsAPI.GetLoggerConfig(),
    updateConfig: (config: LoggerConfig) => WailsAPI.UpdateLoggerConfig(config),

    // Sessions (history)
    getSessions: (): Promise<ProxySession[]> => WailsAPI.GetProxySessions(),
    getSession: (id: string): Promise<ProxySession> => WailsAPI.GetProxySession(id),
    clearSessions: () => WailsAPI.ClearProxySessions(),

    // Events
    onSessionUpdate: (callback: (session: ProxySession) => void) => {
        EventsOn('proxy:session:update', callback);
        return () => EventsOff('proxy:session:update');
    },

    onHistoryCleared: (callback: () => void) => {
        EventsOn('logger:history:cleared', callback);
        return () => EventsOff('logger:history:cleared');
    },

    onStatusChanged: (callback: (data: { active: boolean }) => void) => {
        EventsOn('logger:status:changed', callback);
        return () => EventsOff('logger:status:changed');
    },
};

// ============================================================================
// INTERCEPTOR API
// ============================================================================

export const InterceptorAPI = {
    // Interceptor state
    isActive: () => WailsAPI.IsInterceptorActive(),
    setActive: (active: boolean) => WailsAPI.SetInterceptorActive(active),

    // Filters
    getFilters: (): Promise<InterceptFilters> => WailsAPI.GetInterceptFilters() as Promise<InterceptFilters>,
    setFilters: (filters: InterceptFilters) => WailsAPI.SetInterceptFilters(filters),

    // Pending intercepts
    getPendings: (): Promise<PendingIntercept[]> => WailsAPI.GetPendingIntercepts() as Promise<PendingIntercept[]>,
    getPending: (id: string): Promise<PendingIntercept> => WailsAPI.GetPendingIntercept(id) as Promise<PendingIntercept>,
    clearPendings: () => WailsAPI.ClearPendingIntercepts(),

    // Actions on intercepts
    forward: (interceptId: string, modifications?: {
        method?: string;
        url?: string;
        headers?: Record<string, string>;
        body?: string;
        status_code?: number;
        status_text?: string;
    }) => WailsAPI.ForwardIntercept(interceptId, modifications ?? {}),

    deny: (interceptId: string) => WailsAPI.DenyIntercept(interceptId),

    spoof: (interceptId: string, response: {
        status_code: number;
        status_text: string;
        headers: Record<string, string>;
        body: string;
    }) => WailsAPI.SpoofIntercept(interceptId, response),

    // Events
    onPendingIntercept: (callback: (pending: PendingIntercept) => void) => {
        EventsOn('proxy:intercept:pending', callback);
        return () => EventsOff('proxy:intercept:pending');
    },

    onStatusChanged: (callback: (data: { active: boolean }) => void) => {
        EventsOn('interceptor:status:changed', callback);
        return () => EventsOff('interceptor:status:changed');
    },

    onFiltersUpdated: (callback: (filters: InterceptFilters) => void) => {
        EventsOn('interceptor:filters:updated', callback);
        return () => EventsOff('interceptor:filters:updated');
    },

    onPendingsCleared: (callback: () => void) => {
        EventsOn('interceptor:pendings:cleared', callback);
        return () => EventsOff('interceptor:pendings:cleared');
    },
};