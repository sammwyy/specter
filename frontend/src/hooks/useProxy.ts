import { useState, useEffect, useCallback } from 'react';

import { ProxyAPI, ProxyConfig, ProxyStats } from '@/lib/api-client';

export const useProxy = () => {
    const [isRunning, setIsRunning] = useState(false);
    const [config, setConfig] = useState<ProxyConfig | null>(null);
    const [stats, setStats] = useState<ProxyStats | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Load initial state
    useEffect(() => {
        const loadInitialState = async () => {
            try {
                const [running, currentConfig, currentStats] = await Promise.all([
                    ProxyAPI.isRunning(),
                    ProxyAPI.getConfig(),
                    ProxyAPI.getStats(),
                ]);
                setIsRunning(running);
                setConfig(currentConfig);
                setStats(currentStats);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load proxy state');
            }
        };

        loadInitialState();
    }, []);

    // Listen for state changes
    useEffect(() => {
        const unsubscribeStatus = ProxyAPI.onStatusChanged((data) => {
            setIsRunning(data.running);
            // Update stats when state changes
            ProxyAPI.getStats().then(setStats);
        });

        const unsubscribeConfig = ProxyAPI.onConfigUpdated((newConfig) => {
            setConfig(newConfig);
        });

        return () => {
            unsubscribeStatus();
            unsubscribeConfig();
        };
    }, []);

    // Start proxy
    const startProxy = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            await ProxyAPI.start();
            setIsRunning(true);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to start proxy';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Stop proxy
    const stopProxy = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            await ProxyAPI.stop();
            setIsRunning(false);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to stop proxy';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Update configuration
    const updateConfig = useCallback(async (newConfig: ProxyConfig) => {
        setLoading(true);
        setError(null);
        try {
            await ProxyAPI.updateConfig(newConfig);
            setConfig(newConfig);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to update config';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Refresh statistics
    const refreshStats = useCallback(async () => {
        try {
            const newStats = await ProxyAPI.getStats();
            setStats(newStats);
        } catch (err) {
            console.error('Failed to refresh stats:', err);
        }
    }, []);

    return {
        isRunning,
        config,
        stats,
        loading,
        error,
        startProxy,
        stopProxy,
        updateConfig,
        refreshStats,
    };
};