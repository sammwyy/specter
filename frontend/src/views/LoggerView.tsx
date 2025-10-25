import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProxySession, ContentType } from '@/lib/api-client';
import { useProxy } from '@/hooks/useProxy';
import { useProxyLogger } from '@/hooks/useProxyLogger';
import RequestList from '@/components/requests/RequestList';
import RequestDetails from '@/components/requests/RequestDetails';
import TabHeaderBar from '@/components/global/TabHeaderBar';

export default function LoggerView() {
    const { isRunning, stats } = useProxy();
    const { isActive, setLoggerActive, history, clearHistory } = useProxyLogger();

    const [topPanelHeight, setTopPanelHeight] = useState<number>(50);
    const draggingRef = useRef<null | { startY: number; startHeight: number }>(null);
    const [activeFilter, setActiveFilter] = useState<string>('All');
    const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

    // Get selected session
    const selectedSession = useMemo(() => {
        return history.find(s => s.id === selectedSessionId) || null;
    }, [history, selectedSessionId]);

    function onMouseMove(e: MouseEvent) {
        const dragging = draggingRef.current;
        if (!dragging) return;

        const containerHeight = window.innerHeight - 200;
        const dy = e.clientY - dragging.startY;
        const newHeight = Math.min(80, Math.max(20, dragging.startHeight + (dy / containerHeight) * 100));
        setTopPanelHeight(newHeight);
    }

    function onMouseUp() {
        if (draggingRef.current) {
            draggingRef.current = null;
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        }
    }

    function startDrag(e: React.MouseEvent<HTMLDivElement>) {
        draggingRef.current = { startY: e.clientY, startHeight: topPanelHeight };
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
    }

    return (
        <div className="h-full w-full flex flex-col">
            {/* Main Content - Vertical Layout with Resizable Panels */}
            <div className="flex-1 flex flex-col">
                {/* Top Panel - Request List */}
                <div
                    className="border-b border-border"
                    style={{ height: `${topPanelHeight}%` }}
                >
                    <TabHeaderBar title="HTTP History">
                        <div className="text-xs text-muted-foreground">
                            {history.length} requests
                        </div>
                        {stats && (
                            <div className="text-xs text-muted-foreground">
                                • {stats.completed_sessions} completed
                            </div>
                        )}
                        {/* Filter Badges */}
                        <div className="flex items-center gap-1 ml-4">
                            {['All', 'HTML', 'JSON', 'CSS', 'JS', 'Media', 'XML', 'Form'].map(filter => (
                                <Badge
                                    key={filter}
                                    variant={activeFilter === filter ? 'default' : 'outline'}
                                    className={`cursor-pointer text-xs px-2 py-0.5 ${activeFilter === filter
                                        ? 'bg-accent text-accent-foreground'
                                        : 'hover:bg-accent/50'
                                        }`}
                                    onClick={() => setActiveFilter(filter)}
                                >
                                    {filter}
                                </Badge>
                            ))}
                        </div>
                        <div className="flex items-center gap-2 ml-auto">
                            <div className="flex items-center gap-1">
                                <span className="text-xs text-muted-foreground">Logger:</span>
                                <button
                                    onClick={() => setLoggerActive(!isActive)}
                                    className={`w-8 h-4 rounded-full transition-colors relative ${isActive ? 'bg-accent' : 'bg-muted'
                                        }`}
                                >
                                    <div className={`w-3 h-3 rounded-full bg-white absolute top-0.5 transition-transform ${isActive ? 'translate-x-4' : 'translate-x-0.5'
                                        }`} />
                                </button>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={clearHistory}
                                disabled={history.length === 0}
                                className="text-xs h-7"
                            >
                                Clear History
                            </Button>
                        </div>
                    </TabHeaderBar>
                    <RequestList
                        sessions={history}
                        selectedSessionId={selectedSessionId}
                        onSessionSelect={setSelectedSessionId}
                        activeFilter={activeFilter}
                        onFilterChange={setActiveFilter}
                        isRunning={isRunning}
                        stats={stats ? { completed_sessions: stats.completed_sessions } : undefined}
                        emptyStateMessage="No requests captured yet."
                        emptyStateSubMessage={!isRunning ? 'Start the proxy to begin capturing requests.' :
                            !isActive ? 'Enable the logger to capture requests.' :
                                'Waiting for requests...'}
                    />
                </div>

                {/* Resizer */}
                <div
                    onMouseDown={startDrag}
                    className="h-1 cursor-row-resize bg-border hover:bg-accent transition-colors"
                />

                {/* Bottom Panel - Request/Response Details */}
                <div
                    className="flex"
                    style={{ height: `${100 - topPanelHeight}%` }}
                >
                    <RequestDetails selectedSession={selectedSession} />
                </div>
            </div>
        </div>
    );
}