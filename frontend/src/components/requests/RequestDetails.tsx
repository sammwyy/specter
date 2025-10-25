import { useState } from 'react';
import { ProxySession } from '@/lib/api-client';

interface RequestDetailsProps {
    selectedSession: ProxySession | null;
}

export default function RequestDetails({ selectedSession }: RequestDetailsProps) {
    const [activeRequestTab, setActiveRequestTab] = useState<'headers' | 'query' | 'body' | 'raw'>('headers');
    const [activeResponseTab, setActiveResponseTab] = useState<'headers' | 'body' | 'raw'>('headers');

    function parseQueryParams(url: string): Record<string, string> {
        try {
            const urlObj = new URL(url);
            const params: Record<string, string> = {};
            urlObj.searchParams.forEach((value, key) => {
                params[key] = value;
            });
            return params;
        } catch {
            return {};
        }
    }

    function formatRawRequest(session: ProxySession): string {
        const req = session.request;
        let raw = `${req.method} ${req.path || req.url} HTTP/1.1\n`;
        raw += `Host: ${req.host}\n`;
        Object.entries(req.headers).forEach(([key, value]) => {
            raw += `${key}: ${value}\n`;
        });
        raw += '\n';
        if (req.body) {
            raw += req.body;
        }
        return raw;
    }

    function formatRawResponse(session: ProxySession): string {
        const resp = session.response;
        if (!resp) return '';
        let raw = `HTTP/1.1 ${resp.status_code} ${resp.status_text}\n`;
        Object.entries(resp.headers).forEach(([key, value]) => {
            raw += `${key}: ${value}\n`;
        });
        raw += '\n';
        if (resp.body) {
            raw += resp.body;
        }
        return raw;
    }

    return (
        <div className="flex w-full h-full min-h-0">
            {/* Left - Request Details */}
            <div className="w-1/2 border-r border-border flex flex-col min-h-0">
                <div className="flex border-b border-border flex-shrink-0">
                    <div className="px-3 py-2 text-xs font-medium">Request</div>
                    <button
                        onClick={() => setActiveRequestTab('headers')}
                        className={`px-2 py-1 text-xs font-medium border-b-2 transition-colors ${activeRequestTab === 'headers'
                            ? 'border-accent text-accent'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        Headers
                    </button>
                    <button
                        onClick={() => setActiveRequestTab('query')}
                        className={`px-2 py-1 text-xs font-medium border-b-2 transition-colors ${activeRequestTab === 'query'
                            ? 'border-accent text-accent'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        Query
                    </button>
                    <button
                        onClick={() => setActiveRequestTab('body')}
                        className={`px-2 py-1 text-xs font-medium border-b-2 transition-colors ${activeRequestTab === 'body'
                            ? 'border-accent text-accent'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        Body
                    </button>
                    <button
                        onClick={() => setActiveRequestTab('raw')}
                        className={`px-2 py-1 text-xs font-medium border-b-2 transition-colors ${activeRequestTab === 'raw'
                            ? 'border-accent text-accent'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        Raw
                    </button>
                </div>

                <div className="flex-1 overflow-auto p-2 min-h-0">
                    {selectedSession ? (
                        <div className="h-full">
                            {activeRequestTab === 'headers' && (
                                <div className="rounded-md h-full overflow-auto">
                                    <div className="text-xs font-mono">
                                        <table className="w-full">
                                            <thead>
                                                <tr className="border-b border-border/50">
                                                    <th className="text-left py-1 px-2 text-muted-foreground font-semibold">Key</th>
                                                    <th className="text-left py-1 px-2 text-muted-foreground font-semibold">Value</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {Object.entries(selectedSession.request.headers).map(([key, value]) => (
                                                    <tr key={key} className="border-b border-border/30 hover:bg-accent/20">
                                                        <td className="py-1 px-2 text-muted-foreground font-semibold w-1/3">{key}</td>
                                                        <td className="py-1 px-2 text-foreground break-all">{value}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {activeRequestTab === 'query' && (
                                <div className="bg-muted rounded-md p-2 h-full overflow-auto">
                                    {(() => {
                                        const queryParams = parseQueryParams(selectedSession.request.url);
                                        return Object.keys(queryParams).length > 0 ? (
                                            <div className="text-xs font-mono">
                                                <table className="w-full">
                                                    <thead>
                                                        <tr className="border-b border-border/50">
                                                            <th className="text-left py-1 px-2 text-muted-foreground font-semibold">Key</th>
                                                            <th className="text-left py-1 px-2 text-muted-foreground font-semibold">Value</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {Object.entries(queryParams).map(([key, value]) => (
                                                            <tr key={key} className="border-b border-border/30 hover:bg-accent/20">
                                                                <td className="py-1 px-2 text-muted-foreground font-semibold w-1/3">{key}</td>
                                                                <td className="py-1 px-2 text-foreground break-all">{value}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        ) : (
                                            <div className="text-muted-foreground text-xs">No query parameters</div>
                                        );
                                    })()}
                                </div>
                            )}

                            {activeRequestTab === 'body' && (
                                <div className="bg-muted rounded-md p-2 h-full overflow-auto">
                                    {selectedSession.request.body ? (
                                        <pre className="text-xs font-mono whitespace-pre-wrap break-words max-w-full max-h-full overflow-auto">
                                            {selectedSession.request.body}
                                        </pre>
                                    ) : (
                                        <div className="text-muted-foreground text-xs">No body</div>
                                    )}
                                </div>
                            )}

                            {activeRequestTab === 'raw' && (
                                <div className="bg-muted rounded-md p-2 h-full overflow-auto">
                                    <pre className="text-xs font-mono whitespace-pre-wrap break-words max-w-full max-h-full overflow-auto">
                                        {formatRawRequest(selectedSession)}
                                    </pre>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="h-full flex items-center justify-center text-muted-foreground">
                            <div className="text-center">
                                <div className="text-lg mb-2">No request selected</div>
                                <div className="text-sm">Click on a request from the list above</div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Right - Response Details */}
            <div className="w-1/2 flex flex-col min-h-0">
                <div className="flex border-b border-border flex-shrink-0">
                    <div className="px-3 py-2 text-xs font-medium">Response</div>
                    <button
                        onClick={() => setActiveResponseTab('headers')}
                        className={`px-2 py-1 text-xs font-medium border-b-2 transition-colors ${activeResponseTab === 'headers'
                            ? 'border-accent text-accent'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        Headers
                    </button>
                    <button
                        onClick={() => setActiveResponseTab('body')}
                        className={`px-2 py-1 text-xs font-medium border-b-2 transition-colors ${activeResponseTab === 'body'
                            ? 'border-accent text-accent'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        Body
                    </button>
                    <button
                        onClick={() => setActiveResponseTab('raw')}
                        className={`px-2 py-1 text-xs font-medium border-b-2 transition-colors ${activeResponseTab === 'raw'
                            ? 'border-accent text-accent'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        Raw
                    </button>
                </div>

                <div className="flex-1 overflow-auto p-2 min-h-0">
                    {selectedSession?.response ? (
                        <div className="h-full">
                            {activeResponseTab === 'headers' && (
                                <div className="rounded-md h-full overflow-auto">
                                    <div className="text-xs font-mono">
                                        <table className="w-full">
                                            <thead>
                                                <tr className="border-b border-border/50">
                                                    <th className="text-left py-1 px-2 text-muted-foreground font-semibold">Key</th>
                                                    <th className="text-left py-1 px-2 text-muted-foreground font-semibold">Value</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {Object.entries(selectedSession.response.headers).map(([key, value]) => (
                                                    <tr key={key} className="border-b border-border/30 hover:bg-accent/20">
                                                        <td className="py-1 px-2 text-muted-foreground font-semibold w-1/3">{key}</td>
                                                        <td className="py-1 px-2 text-foreground break-all">{value}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {activeResponseTab === 'body' && (
                                <div className="bg-muted rounded-md p-2 h-full overflow-auto">
                                    {selectedSession.response.body ? (
                                        <pre className="text-xs font-mono whitespace-pre-wrap break-words max-w-full max-h-full overflow-auto">
                                            {selectedSession.response.body}
                                        </pre>
                                    ) : (
                                        <div className="text-muted-foreground text-xs">No body</div>
                                    )}
                                </div>
                            )}

                            {activeResponseTab === 'raw' && (
                                <div className="bg-muted rounded-md p-2 h-full overflow-auto">
                                    <pre className="text-xs font-mono whitespace-pre-wrap break-words max-w-full max-h-full overflow-auto">
                                        {formatRawResponse(selectedSession)}
                                    </pre>
                                </div>
                            )}
                        </div>
                    ) : selectedSession ? (
                        <div className="h-full flex items-center justify-center text-muted-foreground">
                            <div className="text-center">
                                <div className="text-lg mb-2">Response pending</div>
                                <div className="text-sm">Waiting for server response...</div>
                            </div>
                        </div>
                    ) : (
                        <div className="h-full flex items-center justify-center text-muted-foreground">
                            <div className="text-center">
                                <div className="text-lg mb-2">No request selected</div>
                                <div className="text-sm">Click on a request from the list above</div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
