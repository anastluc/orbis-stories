import { useParams, useNavigate, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useStory } from '@/hooks/useStory';
import { storiesService } from '@/services/stories';
import { resourcesService } from '@/services/resources';
import { downloadStoryHTML } from '@/services/export';
import { SlideList } from '@/components/editor/SlideList';
import { Canvas } from '@/components/editor/Canvas';
import { Inspector } from '@/components/editor/Inspector';
import type { Resource } from '@/types';

export function StoryEditor() {
  const { projectId, storyId } = useParams<{ projectId: string; storyId?: string }>();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
  const [actualStoryId, setActualStoryId] = useState<string | undefined>(storyId);
  const [resources, setResources] = useState<Resource[]>([]);
  const [loadingResources, setLoadingResources] = useState(true);

  const {
    story,
    currentSlide,
    currentSlideIndex,
    selectedElement,
    loading,
    error,
    saving,
    setCurrentSlideIndex,
    setSelectedElement,
    saveStory,
    addSlide,
    deleteSlide,
    updateSlide,
    addElement,
    updateElement,
    deleteElement,
  } = useStory(actualStoryId, projectId);

  // Load resources for the project
  useEffect(() => {
    if (!projectId) return;

    const loadResources = async () => {
      try {
        const projectResources = await resourcesService.getProjectResources(projectId);
        // Filter to show only analysis type resources
        const analysisResources = projectResources.filter((r) => r.type === 'analysis');
        setResources(analysisResources);
      } catch (err) {
        console.error('[StoryEditor] Error loading resources:', err);
      } finally {
        setLoadingResources(false);
      }
    };

    loadResources();
  }, [projectId]);

  // Create new story if no storyId provided
  useEffect(() => {
    if (!projectId || !currentUser || storyId || actualStoryId || isCreating) return;

    const createStory = async () => {
      setIsCreating(true);
      try {
        const newStoryId = await storiesService.create({
          projectId,
          title: 'Untitled Story',
          description: '',
          createdBy: currentUser.uid,
        });

        setActualStoryId(newStoryId);
        // Update URL without reload
        navigate(`/project/${projectId}/editor/${newStoryId}`, { replace: true });
      } catch (err) {
        console.error('[StoryEditor] Error creating story:', err);
        alert('Failed to create story');
      } finally {
        setIsCreating(false);
      }
    };

    createStory();
  }, [projectId, storyId, actualStoryId, currentUser, navigate, isCreating]);

  const handleAddResourceToSlide = (resource: Resource) => {
    if (!currentSlide) return;

    const newElement = {
      type: 'resource' as const,
      resourceId: resource.id,
      content: resource.title,
      position: { x: 100, y: 100 },
      size: { width: 600, height: 400 },
    };

    addElement(newElement);
  };

  if (!projectId) {
    return <div className="text-white">Project ID not found</div>;
  }

  if (loading || isCreating) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-400">{isCreating ? 'Creating story...' : 'Loading story...'}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <Link
            to={`/project/${projectId}/admin`}
            className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600"
          >
            Back to Admin
          </Link>
        </div>
      </div>
    );
  }

  if (!story) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <p className="text-gray-400">Story not found</p>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-900 text-white flex flex-col">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to={`/project/${projectId}/admin`}
            className="text-gray-400 hover:text-white transition-colors text-sm"
          >
            ← Back
          </Link>
          <input
            type="text"
            value={story.title}
            onChange={(e) => saveStory({ title: e.target.value })}
            className="bg-gray-700 text-white px-3 py-1 rounded border border-gray-600 focus:border-blue-500 focus:outline-none font-medium min-w-[300px]"
            placeholder="Story title"
          />
          <div className="flex items-center gap-2">
            {saving ? (
              <div className="flex items-center gap-2 text-blue-400 text-sm">
                <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                <span>Saving...</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-green-400 text-sm">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <span>Saved</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => downloadStoryHTML(story)}
            className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 text-sm transition-colors"
          >
            ⬇ Export HTML
          </button>
          <Link
            to={`/project/${projectId}/player/${actualStoryId}`}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm transition-colors"
          >
            ▶ Preview
          </Link>
          <span className="text-gray-400 text-sm">{currentUser?.email}</span>
        </div>
      </header>

      {/* Resource Pool Strip */}
      <div className="bg-gray-800 border-b border-gray-700 px-4 py-2">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-medium text-gray-400 uppercase">Resource Pool</span>
          {loadingResources && (
            <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          )}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2" style={{ scrollbarWidth: 'thin' }}>
          {resources.length === 0 && !loadingResources && (
            <div className="text-xs text-gray-500 py-2">
              No analyses in resource pool. Go to Project Admin to fetch analyses.
            </div>
          )}
          {resources.map((resource) => (
            <button
              key={resource.id}
              onClick={() => handleAddResourceToSlide(resource)}
              className="flex-shrink-0 group relative bg-gray-750 hover:bg-gray-700 border border-gray-600 hover:border-blue-500 rounded-lg px-3 py-2 transition-all cursor-pointer min-w-[200px] max-w-[250px]"
              title={`Click to add to slide: ${resource.title}`}
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-0.5 rounded bg-blue-600 text-white font-medium">
                    {resource.metadata.analysisType || 'Analysis'}
                  </span>
                  <span className="text-xs text-gray-500">{resource.source}</span>
                </div>
                <p className="text-sm text-white font-medium truncate">{resource.title}</p>
                {resource.description && (
                  <p className="text-xs text-gray-400 truncate">{resource.description}</p>
                )}
              </div>
              <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-xs text-blue-400">+ Add</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Editor Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Slide List */}
        <SlideList
          slides={story.slides}
          currentIndex={currentSlideIndex}
          onSelectSlide={setCurrentSlideIndex}
          onAddSlide={addSlide}
          onDeleteSlide={deleteSlide}
        />

        {/* Center: Canvas */}
        <Canvas
          slide={currentSlide || null}
          selectedElement={selectedElement}
          onSelectElement={setSelectedElement}
          onUpdateElement={updateElement}
          onAddElement={addElement}
        />

        {/* Right: Inspector */}
        <Inspector
          slide={currentSlide || null}
          selectedElement={selectedElement}
          onUpdateSlide={(updates) => updateSlide(currentSlideIndex, updates)}
          onUpdateElement={updateElement}
          onDeleteElement={deleteElement}
        />
      </div>
    </div>
  );
}
