import { useState, useEffect, useCallback } from 'react';

import { InterceptorAPI, InterceptFilters, PendingIntercept } from '@/lib/api-client';

export const useInterceptor = () => {
    const [isActive, setIsActive] = useState(false);
    const [filters, setFilters] = useState<InterceptFilters | null>(null);
    const [pendingIntercepts, setPendingIntercepts] = useState<PendingIntercept[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Load initial state
    useEffect(() => {
        const loadInitialState = async () => {
            try {
                const [active, currentFilters, pendings] = await Promise.all([
                    InterceptorAPI.isActive(),
                    InterceptorAPI.getFilters(),
                    InterceptorAPI.getPendings(),
                ]);
                setIsActive(active);
                setFilters(currentFilters);
                setPendingIntercepts(pendings);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load interceptor state');
            }
        };

        loadInitialState();
    }, []);

    // Listen for state changes
    useEffect(() => {
        const unsubscribeStatus = InterceptorAPI.onStatusChanged((data) => {
            setIsActive(data.active);
        });

        const unsubscribeFilters = InterceptorAPI.onFiltersUpdated((newFilters) => {
            setFilters(newFilters);
        });

        const unsubscribePendingIntercept = InterceptorAPI.onPendingIntercept((pending: PendingIntercept) => {
            setPendingIntercepts(prev => [...prev, pending]);
        });

        const unsubscribePendingsCleared = InterceptorAPI.onPendingsCleared(() => {
            setPendingIntercepts([]);
        });

        return () => {
            unsubscribeStatus();
            unsubscribeFilters();
            unsubscribePendingIntercept();
            unsubscribePendingsCleared();
        };
    }, []);

    // Enable/disable interceptor
    const setInterceptorActive = useCallback(async (active: boolean) => {
        setLoading(true);
        setError(null);
        try {
            await InterceptorAPI.setActive(active);
            setIsActive(active);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to update interceptor status';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Update filters
    const updateFilters = useCallback(async (newFilters: InterceptFilters) => {
        setLoading(true);
        setError(null);
        try {
            await InterceptorAPI.setFilters(newFilters);
            setFilters(newFilters);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to update filters';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Forward intercept
    const forwardIntercept = useCallback(async (interceptId: string, modifications?: any) => {
        setLoading(true);
        setError(null);
        try {
            await InterceptorAPI.forward(interceptId, modifications);
            // Update pendings after forward
            const updatedPendings = await InterceptorAPI.getPendings();
            setPendingIntercepts(updatedPendings);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to forward intercept';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Deny intercept
    const denyIntercept = useCallback(async (interceptId: string) => {
        setLoading(true);
        setError(null);
        try {
            await InterceptorAPI.deny(interceptId);
            // Update pendings after deny
            const updatedPendings = await InterceptorAPI.getPendings();
            setPendingIntercepts(updatedPendings);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to deny intercept';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Spoof intercept
    const spoofIntercept = useCallback(async (interceptId: string, spoofedResponse: any) => {
        setLoading(true);
        setError(null);
        try {
            await InterceptorAPI.spoof(interceptId, spoofedResponse);
            // Update pendings after spoof
            const updatedPendings = await InterceptorAPI.getPendings();
            setPendingIntercepts(updatedPendings);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to spoof intercept';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Clear pending intercepts
    const clearPendingIntercepts = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            await InterceptorAPI.clearPendings();
            setPendingIntercepts([]);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to clear pending intercepts';
            setError(message);
            throw new Error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Refresh pending intercepts
    const refreshPendingIntercepts = useCallback(async () => {
        try {
            const pendings = await InterceptorAPI.getPendings();
            setPendingIntercepts(pendings);
        } catch (err) {
            console.error('Failed to refresh pending intercepts:', err);
        }
    }, []);

    return {
        isActive,
        filters,
        pendingIntercepts,
        loading,
        error,
        setInterceptorActive,
        updateFilters,
        forwardIntercept,
        denyIntercept,
        spoofIntercept,
        clearPendingIntercepts,
        refreshPendingIntercepts,
    };
};
