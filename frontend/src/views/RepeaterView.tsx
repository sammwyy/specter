import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ProxySession, RepeaterRequest, ProxyAPI } from '@/lib/api-client';
import TabHeaderBar from '@/components/global/TabHeaderBar';
import RequestDetails from '@/components/requests/RequestDetails';
import KeyValueEditor from '@/components/editor/KeyValueEditor';
import BodyEditor from '@/components/editor/BodyEditor';

interface RepeaterViewProps { }

export default function RepeaterView({ }: RepeaterViewProps) {
    const [activeTab, setActiveTab] = useState<'headers' | 'queries' | 'body' | 'cookies'>('headers');
    const [url, setUrl] = useState('');
    const [method, setMethod] = useState('GET');
    const [loading, setLoading] = useState(false);

    // Request data
    const [headers, setHeaders] = useState<Record<string, string>>({});
    const [queries, setQueries] = useState<Record<string, string>>({});
    const [body, setBody] = useState('');
    const [bodyType, setBodyType] = useState<'text' | 'json' | 'xml' | 'form'>('text');
    const [cookies, setCookies] = useState<Record<string, string>>({});

    // Last request/response
    const [lastRequest, setLastRequest] = useState<ProxySession | null>(null);

    // Auto-set content-type header based on body type
    useEffect(() => {
        const contentTypeMap: Record<string, string> = {
            'text': 'text/plain',
            'json': 'application/json',
            'xml': 'application/xml',
            'form': 'application/x-www-form-urlencoded'
        };

        const contentType = contentTypeMap[bodyType];
        if (contentType) {
            setHeaders(prev => ({
                ...prev,
                'Content-Type': contentType
            }));
        }
    }, [bodyType]);

    // Auto-set content-length header based on body
    useEffect(() => {
        if (body.trim()) {
            const contentLength = new TextEncoder().encode(body).length;
            setHeaders(prev => ({
                ...prev,
                'Content-Length': contentLength.toString()
            }));
        }
    }, [body]);

    // Handle send request
    const handleSend = async () => {
        if (!url.trim()) return;

        setLoading(true);
        try {
            // Build final URL with query params
            const urlObj = new URL(url);
            Object.entries(queries).forEach(([key, value]) => {
                if (key.trim() && value.trim()) {
                    urlObj.searchParams.set(key.trim(), value.trim());
                }
            });

            // Prepare request data
            const requestData: RepeaterRequest = {
                url: urlObj.toString(),
                method: method,
                headers: headers,
                body: body.trim(),
                cookies: cookies,
            };

            // Debug logs
            console.log('Sending request with data:', {
                url: requestData.url,
                method: requestData.method,
                headers: requestData.headers,
                body: requestData.body,
                cookies: requestData.cookies,
                queries: queries
            });

            // Send request via proxy
            const response = await ProxyAPI.sendRequest(requestData);
            setLastRequest(response);

        } catch (error) {
            console.error('Failed to send request:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="h-full w-full flex flex-col">
            {/* Header */}
            <TabHeaderBar title="HTTP Repeater">
                <div className="flex items-center gap-2 ml-4">
                    <Input
                        placeholder="Enter URL..."
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        className="w-80 h-7 text-xs"
                    />
                    <Select value={method} onValueChange={setMethod}>
                        <SelectTrigger className="w-24 h-7 text-xs">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="GET">GET</SelectItem>
                            <SelectItem value="POST">POST</SelectItem>
                            <SelectItem value="PUT">PUT</SelectItem>
                            <SelectItem value="DELETE">DELETE</SelectItem>
                            <SelectItem value="PATCH">PATCH</SelectItem>
                            <SelectItem value="HEAD">HEAD</SelectItem>
                            <SelectItem value="OPTIONS">OPTIONS</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button
                        onClick={handleSend}
                        disabled={loading || !url.trim()}
                        className="h-7 text-xs bg-green-500 hover:bg-green-600 disabled:opacity-50"
                    >
                        {loading ? 'Sending...' : 'Send'}
                    </Button>
                </div>
            </TabHeaderBar>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-h-0">
                {/* Tabs */}
                <div className="flex border-b border-border flex-shrink-0">
                    <button
                        onClick={() => setActiveTab('headers')}
                        className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${activeTab === 'headers'
                            ? 'border-accent text-accent'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        Headers
                    </button>
                    <button
                        onClick={() => setActiveTab('queries')}
                        className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${activeTab === 'queries'
                            ? 'border-accent text-accent'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        Queries
                    </button>
                    <button
                        onClick={() => setActiveTab('body')}
                        className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${activeTab === 'body'
                            ? 'border-accent text-accent'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        Body
                    </button>
                    <button
                        onClick={() => setActiveTab('cookies')}
                        className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${activeTab === 'cookies'
                            ? 'border-accent text-accent'
                            : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                    >
                        Cookies
                    </button>
                </div>

                {/* Tab Content */}
                <div className="flex-1 p-4 overflow-auto min-h-0">
                    {activeTab === 'headers' && (
                        <KeyValueEditor
                            data={headers}
                            onChange={setHeaders}
                            placeholder={{ key: 'Header Name', value: 'Header Value' }}
                        />
                    )}

                    {activeTab === 'queries' && (
                        <KeyValueEditor
                            data={queries}
                            onChange={setQueries}
                            placeholder={{ key: 'Parameter', value: 'Value' }}
                        />
                    )}

                    {activeTab === 'body' && (
                        <BodyEditor
                            value={body}
                            bodyType={bodyType}
                            onValueChange={setBody}
                            onBodyTypeChange={setBodyType}
                        />
                    )}

                    {activeTab === 'cookies' && (
                        <KeyValueEditor
                            data={cookies}
                            onChange={setCookies}
                            placeholder={{ key: 'Cookie Name', value: 'Cookie Value' }}
                        />
                    )}
                </div>
            </div>

            {/* Request/Response Inspector - Always visible and resizable */}
            <div className="border-t border-border flex-shrink-0" style={{ height: '300px' }}>
                <RequestDetails selectedSession={lastRequest} />
            </div>
        </div>
    );
}
