import { useState, useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useProxy } from '@/hooks/useProxy';
import { ProxyConfig } from '@/lib/api-client';
import TabHeaderBar from '@/components/global/TabHeaderBar';

export default function ProxyView() {
    const { isRunning, config, stats, loading, error, startProxy, stopProxy, updateConfig } = useProxy();

    const [formData, setFormData] = useState<ProxyConfig>({
        port: 8080,
        listen_address: '127.0.0.1',
        enable_ssl: false,
        cert_file: '',
        key_file: '',
        max_connections: 100,
        buffer_size: 4096,
        timeout: 30,
    });

    const [hasChanges, setHasChanges] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Formato de uptime
    const formatUptime = (seconds: number): string => {
        if (seconds < 60) return `${seconds}s`;
        if (seconds < 3600) {
            const mins = Math.floor(seconds / 60);
            const secs = seconds % 60;
            return `${mins}m ${secs}s`;
        }
        const hours = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        return `${hours}h ${mins}m`;
    };

    // Cargar configuración actual
    useEffect(() => {
        if (config) {
            setFormData(config);
        }
    }, [config]);

    // Detectar cambios
    useEffect(() => {
        if (!config) return;
        const changed = JSON.stringify(formData) !== JSON.stringify(config);
        setHasChanges(changed);
    }, [formData, config]);

    const handleInputChange = (field: keyof ProxyConfig, value: string | number | boolean) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSaveConfig = async () => {
        setIsSaving(true);
        try {
            await updateConfig(formData);
            setHasChanges(false);
        } catch (err) {
            console.error('Failed to save config:', err);
        } finally {
            setIsSaving(false);
        }
    };

    const handleResetConfig = () => {
        if (config) {
            setFormData(config);
            setHasChanges(false);
        }
    };

    const handleToggleProxy = async () => {
        try {
            if (isRunning) {
                await stopProxy();
            } else {
                await startProxy();
            }
        } catch (err) {
            console.error('Failed to toggle proxy:', err);
        }
    };


    return (
        <div className="h-full w-full flex flex-col">
            {/* Header */}
            <TabHeaderBar title="Proxy Configuration">
                {stats && (
                    <>
                        {stats.pending_sessions > 0 && (
                            <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-500 border-blue-500/20">
                                {stats.pending_sessions} pending
                            </Badge>
                        )}
                        {stats.intercepted_sessions > 0 && (
                            <Badge variant="outline" className="text-xs bg-yellow-500/10 text-yellow-500 border-yellow-500/20">
                                {stats.intercepted_sessions} intercepted
                            </Badge>
                        )}
                    </>
                )}
                <div className="ml-auto">
                    <Button
                        onClick={handleToggleProxy}
                        disabled={loading}
                        className={isRunning ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}
                        size="sm"
                    >
                        {loading ? 'Loading...' : isRunning ? 'Stop Proxy' : 'Start Proxy'}
                    </Button>
                </div>
            </TabHeaderBar>
            {error && (
                <div className="p-2 text-sm text-red-500 bg-red-50 border-b border-red-200">
                    Error: {error}
                </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-auto p-6">
                <div className="max-w-3xl mx-auto space-y-6">
                    {/* Network Settings */}
                    <div className="border border-border rounded-lg p-4">
                        <h3 className="text-sm font-semibold mb-4">Network Settings</h3>
                        <div className="space-y-4">
                            {/* Listen Address */}
                            <div className="grid grid-cols-3 gap-4 items-center">
                                <label className="text-sm font-medium">Listen Address</label>
                                <input
                                    type="text"
                                    value={formData.listen_address}
                                    onChange={(e) => handleInputChange('listen_address', e.target.value)}
                                    disabled={isRunning}
                                    className="col-span-2 px-3 py-2 text-sm border border-border rounded-md bg-background disabled:opacity-50 disabled:cursor-not-allowed"
                                    placeholder="127.0.0.1"
                                />
                            </div>

                            {/* Port */}
                            <div className="grid grid-cols-3 gap-4 items-center">
                                <label className="text-sm font-medium">Port</label>
                                <input
                                    type="number"
                                    value={formData.port}
                                    onChange={(e) => handleInputChange('port', parseInt(e.target.value) || 0)}
                                    disabled={isRunning}
                                    className="col-span-2 px-3 py-2 text-sm border border-border rounded-md bg-background disabled:opacity-50 disabled:cursor-not-allowed"
                                    placeholder="8080"
                                    min="1"
                                    max="65535"
                                />
                            </div>

                            {/* Max Connections */}
                            <div className="grid grid-cols-3 gap-4 items-center">
                                <label className="text-sm font-medium">Max Connections</label>
                                <input
                                    type="number"
                                    value={formData.max_connections}
                                    onChange={(e) => handleInputChange('max_connections', parseInt(e.target.value) || 0)}
                                    disabled={isRunning}
                                    className="col-span-2 px-3 py-2 text-sm border border-border rounded-md bg-background disabled:opacity-50 disabled:cursor-not-allowed"
                                    placeholder="100"
                                    min="1"
                                />
                            </div>

                            {/* Timeout */}
                            <div className="grid grid-cols-3 gap-4 items-center">
                                <label className="text-sm font-medium">Timeout (seconds)</label>
                                <input
                                    type="number"
                                    value={formData.timeout}
                                    onChange={(e) => handleInputChange('timeout', parseInt(e.target.value) || 0)}
                                    disabled={isRunning}
                                    className="col-span-2 px-3 py-2 text-sm border border-border rounded-md bg-background disabled:opacity-50 disabled:cursor-not-allowed"
                                    placeholder="30"
                                    min="1"
                                />
                            </div>

                            {/* Buffer Size */}
                            <div className="grid grid-cols-3 gap-4 items-center">
                                <label className="text-sm font-medium">Buffer Size (bytes)</label>
                                <input
                                    type="number"
                                    value={formData.buffer_size}
                                    onChange={(e) => handleInputChange('buffer_size', parseInt(e.target.value) || 0)}
                                    disabled={isRunning}
                                    className="col-span-2 px-3 py-2 text-sm border border-border rounded-md bg-background disabled:opacity-50 disabled:cursor-not-allowed"
                                    placeholder="4096"
                                    min="512"
                                />
                            </div>
                        </div>
                    </div>

                    {/* SSL Settings */}
                    <div className="border border-border rounded-lg p-4">
                        <h3 className="text-sm font-semibold mb-4">SSL/TLS Settings</h3>
                        <div className="space-y-4">
                            {/* Enable SSL */}
                            <div className="flex items-center justify-between">
                                <label className="text-sm font-medium">Enable SSL/TLS</label>
                                <input
                                    type="checkbox"
                                    checked={formData.enable_ssl}
                                    onChange={(e) => handleInputChange('enable_ssl', e.target.checked)}
                                    disabled={isRunning}
                                    className="w-4 h-4 text-accent bg-background border-border rounded focus:ring-accent focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                            </div>

                            {formData.enable_ssl && (
                                <>
                                    {/* Certificate File */}
                                    <div className="grid grid-cols-3 gap-4 items-center">
                                        <label className="text-sm font-medium">Certificate File</label>
                                        <input
                                            type="text"
                                            value={formData.cert_file}
                                            onChange={(e) => handleInputChange('cert_file', e.target.value)}
                                            disabled={isRunning}
                                            className="col-span-2 px-3 py-2 text-sm border border-border rounded-md bg-background disabled:opacity-50 disabled:cursor-not-allowed"
                                            placeholder="/path/to/cert.pem"
                                        />
                                    </div>

                                    {/* Key File */}
                                    <div className="grid grid-cols-3 gap-4 items-center">
                                        <label className="text-sm font-medium">Key File</label>
                                        <input
                                            type="text"
                                            value={formData.key_file}
                                            onChange={(e) => handleInputChange('key_file', e.target.value)}
                                            disabled={isRunning}
                                            className="col-span-2 px-3 py-2 text-sm border border-border rounded-md bg-background disabled:opacity-50 disabled:cursor-not-allowed"
                                            placeholder="/path/to/key.pem"
                                        />
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Statistics */}
                    {stats && (
                        <div className="border border-border rounded-lg p-4">
                            <h3 className="text-sm font-semibold mb-4">Statistics</h3>
                            <div className="grid grid-cols-3 gap-4">
                                <div className="bg-muted rounded-md p-3">
                                    <div className="text-xs text-muted-foreground mb-1">Total Sessions</div>
                                    <div className="text-2xl font-semibold">{stats.total_sessions}</div>
                                </div>
                                <div className="bg-muted rounded-md p-3">
                                    <div className="text-xs text-muted-foreground mb-1">Completed</div>
                                    <div className="text-2xl font-semibold text-green-500">{stats.completed_sessions}</div>
                                </div>
                                <div className="bg-muted rounded-md p-3">
                                    <div className="text-xs text-muted-foreground mb-1">Pending</div>
                                    <div className="text-2xl font-semibold text-blue-500">{stats.pending_sessions}</div>
                                </div>
                                <div className="bg-muted rounded-md p-3">
                                    <div className="text-xs text-muted-foreground mb-1">Intercepted</div>
                                    <div className="text-2xl font-semibold text-yellow-500">{stats.intercepted_sessions}</div>
                                </div>
                                <div className="bg-muted rounded-md p-3">
                                    <div className="text-xs text-muted-foreground mb-1">Denied</div>
                                    <div className="text-2xl font-semibold text-red-500">{stats.denied_sessions}</div>
                                </div>
                                <div className="bg-muted rounded-md p-3">
                                    <div className="text-xs text-muted-foreground mb-1">Avg Duration</div>
                                    <div className="text-2xl font-semibold">
                                        {stats.average_duration > 0
                                            ? `${(stats.average_duration / 1000000).toFixed(0)} ms`
                                            : '-'}
                                    </div>
                                </div>
                            </div>

                            {/* Proxy Info */}
                            <div className="mt-4 pt-4 border-t border-border">
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <span className="text-muted-foreground">Proxy Address:</span>
                                        <span className="ml-2 font-mono">{stats.proxy_address}:{stats.proxy_port}</span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">Uptime:</span>
                                        <span className="ml-2 font-mono">
                                            {stats.uptime > 0
                                                ? formatUptime(stats.uptime)
                                                : 'Not running'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Action Buttons */}
                    {hasChanges && (
                        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
                            <div className="text-sm text-muted-foreground mr-auto">
                                You have unsaved changes
                            </div>
                            <Button
                                variant="outline"
                                onClick={handleResetConfig}
                                disabled={isSaving || isRunning}
                            >
                                Reset
                            </Button>
                            <Button
                                onClick={handleSaveConfig}
                                disabled={isSaving || isRunning}
                            >
                                {isSaving ? 'Saving...' : 'Save Configuration'}
                            </Button>
                        </div>
                    )}

                    {isRunning && (
                        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3">
                            <div className="text-sm text-yellow-500">
                                ⚠️ Stop the proxy to modify configuration settings
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}