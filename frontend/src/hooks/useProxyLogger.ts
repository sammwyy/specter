import { useState, useEffect, useCallback } from 'react';

import { LoggerAPI, ProxySession, LoggerConfig } from '@/lib/api-client';

export const useProxyLogger = () => {
    const [isActive, setIsActive] = useState(true);
    const [history, setHistory] = useState<ProxySession[]>([]);
    const [config, setConfig] = useState<LoggerConfig | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Load initial state
    useEffect(() => {
        const loadInitialState = async () => {
            try {
                const [active, sessions, currentConfig] = await Promise.all([
                    LoggerAPI.isActive(),
                    LoggerAPI.getSessions(),
                    LoggerAPI.getConfig(),
                ]);
                setIsActive(active);
                setHistory(sessions);
                setConfig(currentConfig);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load logger state');
            }
        };

        loadInitialState();
    }, []);

    // Listen for new sessions and real-time updates
    useEffect(() => {
        const unsubscribeSession = LoggerAPI.onSessionUpdate((session) => {
            setHistory((prev) => {
                // Check if session already exists
                const index = prev.findIndex((s) => s.id === session.id);
                if (index >= 0) {
                    // Update existing session
                    const newHistory = [...prev];
                    newHistory[index] = session;
                    return newHistory;
                } else {
                    // Add new session at the beginning
                    return [session, ...prev];
                }
            });
        });

        const unsubscribeCleared = LoggerAPI.onHistoryCleared(() => {
            setHistory([]);
        });

        const unsubscribeStatus = LoggerAPI.onStatusChanged((data) => {
            setIsActive(data.active);
        });

        return () => {
            unsubscribeSession();
            unsubscribeCleared();
            unsubscribeStatus();
        };
    }, []);

    // Enable/Disable logger
    const setLoggerActive = useCallback(async (active: boolean) => {
        setLoading(true);
        setError(null);
        try {
            await LoggerAPI.setActive(active);
            setIsActive(active);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to update logger status';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Clear history
    const clearHistory = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            await LoggerAPI.clearSessions();
            setHistory([]);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to clear history';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Get session by ID
    const getSession = useCallback(async (id: string) => {
        try {
            return await LoggerAPI.getSession(id);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to get session';
            setError(message);
            throw new Error(message);
        }
    }, []);

    // Update configuration
    const updateConfig = useCallback(async (newConfig: LoggerConfig) => {
        setLoading(true);
        setError(null);
        try {
            await LoggerAPI.updateConfig(newConfig);
            setConfig(newConfig);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to update config';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Filter history locally
    const filterHistory = useCallback((
        filters: {
            method?: string;
            host?: string;
            status?: number;
            protocol?: string;
        }
    ) => {
        return history.filter((session) => {
            if (filters.method && session.request.method !== filters.method) return false;
            if (filters.host && !session.request.host.includes(filters.host)) return false;
            if (filters.status && session.response?.status_code !== filters.status) return false;
            if (filters.protocol && session.request.protocol !== filters.protocol) return false;
            return true;
        });
    }, [history]);

    return {
        isActive,
        history,
        config,
        loading,
        error,
        setLoggerActive,
        clearHistory,
        getSession,
        updateConfig,
        filterHistory,
    };
};