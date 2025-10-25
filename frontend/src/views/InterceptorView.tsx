import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProxySession } from '@/lib/api-client';
import { useProxy } from '@/hooks/useProxy';
import { useProxyLogger } from '@/hooks/useProxyLogger';
import { useInterceptor } from '@/hooks/useProxyInterceptor';
import RequestList from '@/components/requests/RequestList';
import RequestDetails from '@/components/requests/RequestDetails';
import TabHeaderBar from '@/components/global/TabHeaderBar';
import InterceptorFilters from '@/components/interceptor/InterceptorFilters';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';

export default function InterceptorView() {
    const { isRunning, stats } = useProxy();
    const { history } = useProxyLogger();
    const { isActive, setInterceptorActive, pendingIntercepts, filters, updateFilters, forwardIntercept, denyIntercept } = useInterceptor();

    const [topPanelHeight, setTopPanelHeight] = useState<number>(50);
    const draggingRef = useRef<null | { startY: number; startHeight: number }>(null);
    const [activeFilter, setActiveFilter] = useState<string>('All');
    const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

    // Get selected session
    const selectedSession = useMemo(() => {
        return history.find(s => s.id === selectedSessionId) || null;
    }, [history, selectedSessionId]);

    // Check if selected session has pending intercept
    const selectedPendingIntercept = useMemo(() => {
        if (!selectedSessionId) return null;
        return pendingIntercepts.find(p => p.session_id === selectedSessionId) || null;
    }, [pendingIntercepts, selectedSessionId]);

    // Check if we can show action buttons (only for pending intercepts)
    const canShowActions = selectedPendingIntercept !== null;
    const isRequestIntercept = selectedPendingIntercept?.type === 'request';

    // Create combined list of all pending intercepts
    const pendingSessions = useMemo(() => {
        return pendingIntercepts.map(intercept => {
            const session = history.find(s => s.id === intercept.session_id);
            if (!session) return null;

            return {
                ...session,
                interceptId: intercept.id,
                interceptType: intercept.type,
                isPending: true,
            };
        }).filter(Boolean) as (ProxySession & { interceptId: string; interceptType: string; isPending: boolean })[];
    }, [pendingIntercepts, history]);

    // Action handlers
    const handleForward = async () => {
        if (selectedPendingIntercept) {
            try {
                await forwardIntercept(selectedPendingIntercept.id);
            } catch (error) {
                console.error('Failed to forward intercept:', error);
            }
        }
    };

    const handleDeny = async () => {
        if (selectedPendingIntercept) {
            try {
                await denyIntercept(selectedPendingIntercept.id);
            } catch (error) {
                console.error('Failed to deny intercept:', error);
            }
        }
    };

    const handleDenyWithCraftedResponse = async () => {
        if (selectedPendingIntercept) {
            try {
                // TODO: Implement crafted response functionality
                await denyIntercept(selectedPendingIntercept.id);
            } catch (error) {
                console.error('Failed to deny with crafted response:', error);
            }
        }
    };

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
        <div className="h-full w-full flex flex-col overflow-hidden">
            {/* Main Content - Vertical Layout with Resizable Panels */}
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
                {/* Top Panel - Request List */}
                <div
                    className="border-b border-border flex flex-col min-h-0 overflow-hidden"
                    style={{ height: `${topPanelHeight}%` }}
                >
                    <TabHeaderBar title="HTTP Interceptor">
                        {/* Action Buttons - Always show but disabled when no selection */}
                        <div className="flex items-center gap-2 ml-4">
                            <Button
                                onClick={handleForward}
                                disabled={!canShowActions}
                                size="sm"
                                className="h-7 text-xs bg-green-500 hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Forward
                            </Button>
                            {isRequestIntercept ? (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            disabled={!canShowActions}
                                            size="sm"
                                            className="h-7 text-xs bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            Deny
                                            <ChevronDown className="w-3 h-3 ml-1" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="start">
                                        <DropdownMenuItem onClick={handleDeny}>
                                            Deny
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={handleDenyWithCraftedResponse}>
                                            Deny with crafted response
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            ) : (
                                <Button
                                    onClick={handleDeny}
                                    disabled={!canShowActions}
                                    size="sm"
                                    className="h-7 text-xs bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Deny
                                </Button>
                            )}
                        </div>

                        {/* Interceptor Filters */}
                        <div className="ml-4">
                            <InterceptorFilters
                                filters={filters}
                                onFiltersChange={updateFilters}
                            />
                        </div>

                        {/* Interceptor Switch - Moved to far right */}
                        <div className="flex items-center gap-2 ml-auto">
                            <div className="flex items-center gap-1">
                                <span className="text-xs text-muted-foreground">Interceptor:</span>
                                <button
                                    onClick={() => setInterceptorActive(!isActive)}
                                    className={`w-8 h-4 rounded-full transition-colors relative ${isActive ? 'bg-accent' : 'bg-muted'
                                        }`}
                                >
                                    <div className={`w-3 h-3 rounded-full bg-white absolute top-0.5 transition-transform ${isActive ? 'translate-x-4' : 'translate-x-0.5'
                                        }`} />
                                </button>
                            </div>
                        </div>
                    </TabHeaderBar>
                    <div className="flex-1 overflow-hidden">
                        <RequestList
                            sessions={pendingSessions}
                            selectedSessionId={selectedSessionId}
                            onSessionSelect={setSelectedSessionId}
                            activeFilter={activeFilter}
                            onFilterChange={setActiveFilter}
                            isRunning={isRunning}
                            showTypeLabel={true}
                            emptyStateMessage="No pending intercepts to handle."
                            emptyStateSubMessage={!isRunning ? 'Start the proxy to begin intercepting requests.' :
                                !isActive ? 'Enable the interceptor to begin intercepting requests.' :
                                    'Waiting for requests/responses to intercept...'}
                        />
                    </div>
                </div>

                {/* Resizer */}
                <div
                    onMouseDown={startDrag}
                    className="h-1 cursor-row-resize bg-border hover:bg-accent transition-colors"
                />

                {/* Bottom Panel - Request/Response Details */}
                <div
                    className="flex min-h-0 overflow-hidden"
                    style={{ height: `${100 - topPanelHeight}%` }}
                >
                    <RequestDetails selectedSession={selectedSession} />
                </div>
            </div>
        </div>
    );
}
