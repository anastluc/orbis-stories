import { useState, useEffect, useRef } from 'react';
import { resourcesService } from '@/services/resources';
import type { Resource } from '@/types';

export function useResources(projectId: string | undefined) {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (!projectId) {
      setLoading(false);
      return;
    }

    // Prevent duplicate fetches in React StrictMode
    if (fetchedRef.current) {
      console.log('[useResources] Skipping duplicate fetch');
      return;
    }

    fetchedRef.current = true;

    const fetchResources = async () => {
      console.log('[useResources] Starting fetch for project:', projectId);
      setLoading(true);
      setError(null);

      try {
        const fetchedResources = await resourcesService.getProjectResources(projectId);
        console.log('[useResources] Fetched resources:', fetchedResources);
        setResources(fetchedResources);
      } catch (err) {
        console.error('[useResources] Error fetching resources:', err);
        setError(err instanceof Error ? err.message : 'Failed to load resources');
      } finally {
        setLoading(false);
      }
    };

    fetchResources();
  }, [projectId]);

  const deleteResource = async (resourceId: string) => {
    try {
      await resourcesService.delete(resourceId);
      setResources((prev) => prev.filter((r) => r.id !== resourceId));
    } catch (err) {
      console.error('[useResources] Error deleting resource:', err);
      throw err;
    }
  };

  const updateResource = async (resourceId: string, updates: Partial<Resource>) => {
    try {
      await resourcesService.update(resourceId, updates);
      setResources((prev) =>
        prev.map((r) => (r.id === resourceId ? { ...r, ...updates } : r))
      );
    } catch (err) {
      console.error('[useResources] Error updating resource:', err);
      throw err;
    }
  };

  return {
    resources,
    loading,
    error,
    deleteResource,
    updateResource,
  };
}
