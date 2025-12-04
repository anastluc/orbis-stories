import { useState, useEffect, useRef } from 'react';
import { projectsService } from '@/services/projects';
import type { Project } from '@/types';

export function useProjects(userId: string | undefined) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    // Prevent duplicate fetches in React StrictMode
    if (fetchedRef.current) {
      console.log('[useProjects] Skipping duplicate fetch (already fetched)');
      return;
    }

    const fetchProjects = async () => {
      try {
        fetchedRef.current = true;
        setLoading(true);
        console.log('[useProjects] Fetching projects for user:', userId);
        const data = await projectsService.getUserProjects(userId);
        console.log('[useProjects] Fetched projects:', data);
        setProjects(data);
        setError(null);
      } catch (err: any) {
        console.error('[useProjects] Error fetching projects:', err);
        console.error('[useProjects] Error code:', err.code);
        console.error('[useProjects] Error message:', err.message);
        setError(err.message || 'Failed to fetch projects');
        fetchedRef.current = false; // Allow retry on error
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [userId]);

  const createProject = async (name: string, description?: string) => {
    if (!userId) throw new Error('User not authenticated');

    try {
      console.log('[useProjects] Creating project:', { name, description, ownerId: userId });
      const projectId = await projectsService.create({
        name,
        description,
        ownerId: userId,
      });
      console.log('[useProjects] Project created with ID:', projectId);

      // Refresh projects list
      console.log('[useProjects] Refreshing projects list...');
      fetchedRef.current = false; // Allow re-fetch
      const data = await projectsService.getUserProjects(userId);
      console.log('[useProjects] Projects refreshed:', data);
      setProjects(data);

      return projectId;
    } catch (err: any) {
      console.error('[useProjects] Error creating project:', err);
      console.error('[useProjects] Error code:', err.code);
      console.error('[useProjects] Error message:', err.message);
      throw new Error(err.message || 'Failed to create project');
    }
  };

  const deleteProject = async (projectId: string) => {
    try {
      await projectsService.delete(projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
    } catch (err: any) {
      throw new Error(err.message || 'Failed to delete project');
    }
  };

  return {
    projects,
    loading,
    error,
    createProject,
    deleteProject,
  };
}
