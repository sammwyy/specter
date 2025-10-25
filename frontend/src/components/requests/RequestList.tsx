import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { ProxySession, ContentType } from '@/lib/api-client';

interface RequestListProps {
    sessions: ProxySession[];
    selectedSessionId: string | null;
    onSessionSelect: (sessionId: string) => void;
    activeFilter: string;
    onFilterChange: (filter: string) => void;
    isRunning: boolean;
    stats?: {
        completed_sessions: number;
    };
    emptyStateMessage?: string;
    emptyStateSubMessage?: string;
    typeLabel?: string; // Optional label to show REQ/RES
    showTypeLabel?: boolean; // Show REQ/RES labels in the list
}

export default function RequestList({
    sessions,
    selectedSessionId,
    onSessionSelect,
    activeFilter,
    onFilterChange,
    isRunning,
    stats,
    emptyStateMessage = "No requests captured yet.",
    emptyStateSubMessage,
    typeLabel,
    showTypeLabel = false
}: RequestListProps) {
    const statusDot = useMemo(() => isRunning ? 'bg-green-500' : 'bg-red-500', [isRunning]);

    // Format helpers
    function formatBytes(bytes: number): string {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    function formatDuration(ns: number): string {
        const ms = ns / 1000000;
        if (ms < 1000) return `${Math.round(ms)} ms`;
        if (ms < 60000) return `${(ms / 1000).toFixed(1)} s`;
        const minutes = Math.floor(ms / 60000);
        const seconds = Math.floor((ms % 60000) / 1000);
        return `${minutes}m ${seconds}s`;
    }

    function getContentType(contentTypeHeader: string): ContentType {
        const contentType = contentTypeHeader.toLowerCase();
        if (contentType.includes('application/json')) return 'json';
        if (contentType.includes('text/html')) return 'html';
        if (contentType.includes('text/xml') || contentType.includes('application/xml')) return 'xml';
        if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) return 'xhr';
        if (contentType.includes('text/css')) return 'css';
        if (contentType.includes('application/javascript') || contentType.includes('text/javascript')) return 'js';
        if (contentType.includes('image/') || contentType.includes('video/') || contentType.includes('audio/')) return 'media';
        if (contentType.includes('application/x-yaml') || contentType.includes('text/yaml')) return 'yml';
        return 'other';
    }

    function getTypeLabel(type: ContentType): string {
        const labels: Record<ContentType, string> = {
            html: 'HTML',
            xhr: 'Form',
            json: 'JSON',
            xml: 'XML',
            yml: 'YML',
            media: 'Media',
            js: 'JS',
            css: 'CSS',
            other: 'Other'
        };
        return labels[type];
    }

    function filterSessions(sessions: ProxySession[], filter: string): ProxySession[] {
        if (filter === 'All') return sessions;
        return sessions.filter(session => {
            const requestType = getContentType(session.request.content_type || '');
            const responseType = session.response ? getContentType(session.response.content_type || '') : null;
            const filterLower = filter.toLowerCase();
            return getTypeLabel(requestType).toLowerCase() === filterLower ||
                (responseType && getTypeLabel(responseType).toLowerCase() === filterLower);
        });
    }

    const filteredSessions = useMemo(() =>
        filterSessions(sessions, activeFilter),
        [sessions, activeFilter]
    );

    return (
        <div className="flex-1 overflow-auto">
            {filteredSessions.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                    {emptyStateMessage}
                    <div className="mt-2 text-xs">
                        {emptyStateSubMessage}
                    </div>
                </div>
            ) : (
                <div className="w-full">
                    {/* Table Header */}
                    <div className="sticky top-0 border-b border-border z-10">
                        <div className="grid gap-2 px-2 py-1 text-xs font-medium text-muted-foreground"
                            style={{ gridTemplateColumns: '60px 60px 1fr 80px 80px 60px 60px 60px 80px' }}>
                            <div>{typeLabel ? `${typeLabel} Code` : 'Code'}</div>
                            <div>Method</div>
                            <div>URL</div>
                            <div>Time</div>
                            <div>Duration</div>
                            <div>Req</div>
                            <div>Res</div>
                            <div>Type</div>
                            <div>Status</div>
                        </div>
                    </div>

                    {/* Table Body */}
                    <div className="divide-y divide-border">
                        {filteredSessions.map((session, index) => {
                            const isSelected = selectedSessionId === session.id;
                            const response = session.response;
                            const statusCode = response?.status_code || 0;
                            const duration = session.duration || 0;
                            const requestSize = session.request.body?.length || 0;
                            const responseSize = response?.size || 0;
                            const isEven = index % 2 === 0;
                            const requestType = getContentType(session.request.content_type || '');
                            const responseType = response ? getContentType(response.content_type || '') : null;

                            return (
                                <div
                                    key={session.id}
                                    onClick={() => onSessionSelect(session.id)}
                                    className={`px-2 py-1 cursor-pointer hover:bg-accent/50 transition-colors grid gap-2 items-center text-xs ${isSelected ? 'bg-accent/20' :
                                        isEven ? 'bg-background' : 'bg-muted/30'
                                        }`}
                                    style={{ gridTemplateColumns: '60px 60px 1fr 80px 80px 60px 60px 60px 80px' }}
                                >
                                    {/* Code */}
                                    <div className="flex-shrink-0">
                                        {showTypeLabel && (session as any).interceptType ? (
                                            <span className={`px-1 py-0.5 rounded font-mono text-xs ${(session as any).interceptType === 'request'
                                                    ? 'bg-blue-500/20 text-blue-500'
                                                    : 'bg-purple-500/20 text-purple-500'
                                                }`}>
                                                {(session as any).interceptType === 'request' ? 'REQ' : 'RES'}
                                            </span>
                                        ) : (
                                            <span className={`px-1 py-0.5 rounded font-mono text-xs ${statusCode >= 200 && statusCode < 300 ? 'bg-green-500/20 text-green-500' :
                                                statusCode >= 300 && statusCode < 400 ? 'bg-blue-500/20 text-blue-500' :
                                                    statusCode >= 400 && statusCode < 500 ? 'bg-yellow-500/20 text-yellow-500' :
                                                        statusCode >= 500 ? 'bg-red-500/20 text-red-500' :
                                                            'bg-gray-500/20 text-gray-500'
                                                }`}>
                                                {statusCode || '...'}
                                            </span>
                                        )}
                                    </div>

                                    {/* Method */}
                                    <div className="flex-shrink-0">
                                        <span className="px-1 py-0.5 rounded bg-secondary font-mono text-xs">
                                            {session.request.method}
                                        </span>
                                    </div>

                                    {/* URL */}
                                    <div className="min-w-0 truncate font-medium text-xs">
                                        {session.request.url}
                                    </div>

                                    {/* Time */}
                                    <div className="flex-shrink-0 text-muted-foreground text-xs">
                                        {new Date(session.request.timestamp).toLocaleTimeString()}
                                    </div>

                                    {/* Duration */}
                                    <div className="flex-shrink-0 text-muted-foreground text-xs">
                                        {duration > 0 ? formatDuration(duration) : '...'}
                                    </div>

                                    {/* Request Size */}
                                    <div className="flex-shrink-0 text-muted-foreground text-xs">
                                        {requestSize > 0 ? formatBytes(requestSize) : '-'}
                                    </div>

                                    {/* Response Size */}
                                    <div className="flex-shrink-0 text-muted-foreground text-xs">
                                        {responseSize > 0 ? formatBytes(responseSize) : '-'}
                                    </div>

                                    {/* Type */}
                                    <div className="flex-shrink-0">
                                        <span className="px-1 py-0.5 rounded bg-secondary/50 text-muted-foreground text-xs">
                                            {responseType ? getTypeLabel(responseType) : getTypeLabel(requestType)}
                                        </span>
                                    </div>

                                    {/* Status */}
                                    <div className="flex-shrink-0">
                                        <span className={`px-1 py-0.5 rounded text-xs font-medium ${session.status === 'completed' ? 'bg-green-500/20 text-green-500' :
                                            session.status === 'intercepted' ? 'bg-yellow-500/20 text-yellow-500' :
                                                session.status === 'denied' ? 'bg-red-500/20 text-red-500' :
                                                    session.status === 'spoofed' ? 'bg-purple-500/20 text-purple-500' :
                                                        'bg-gray-500/20 text-gray-500'
                                            }`}>
                                            {session.status}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
