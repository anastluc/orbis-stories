import { useParams, Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { AdminImportPanel } from '@/components/AdminImportPanel';
import { AssetUpload } from '@/components/AssetUpload';
import { resourcesService } from '@/services/resources';
import { storiesService } from '@/services/stories';
import { generateMockAnalyses } from '@/utils/mockAnalyses';
import type { Story } from '@/types';

export function ProjectAdmin() {
  const { projectId } = useParams<{ projectId: string }>();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [generatingMocks, setGeneratingMocks] = useState(false);
  const [mockMessage, setMockMessage] = useState('');
  const [stories, setStories] = useState<Story[]>([]);
  const [loadingStories, setLoadingStories] = useState(true);
  const [uploadedAssets, setUploadedAssets] = useState<any[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(true);

  if (!projectId) {
    return <div>Project ID not found</div>;
  }

  // Load stories
  useEffect(() => {
    if (!projectId) return;

    const loadStories = async () => {
      try {
        const projectStories = await storiesService.getProjectStories(projectId);
        setStories(projectStories);
      } catch (err) {
        console.error('[ProjectAdmin] Error loading stories:', err);
      } finally {
        setLoadingStories(false);
      }
    };

    loadStories();
  }, [projectId]);

  // Load uploaded assets
  useEffect(() => {
    if (!projectId) return;

    const loadAssets = async () => {
      try {
        const projectResources = await resourcesService.getProjectResources(projectId);
        const assets = projectResources.filter((r) => r.source === 'uploaded');
        setUploadedAssets(assets);
      } catch (err) {
        console.error('[ProjectAdmin] Error loading assets:', err);
      } finally {
        setLoadingAssets(false);
      }
    };

    loadAssets();
  }, [projectId]);

  const handleUploadComplete = async () => {
    // Refresh the assets list after upload
    console.log('[ProjectAdmin] Upload completed, refreshing assets...');
    try {
      const projectResources = await resourcesService.getProjectResources(projectId);
      const assets = projectResources.filter((r) => r.source === 'uploaded');
      setUploadedAssets(assets);
    } catch (err) {
      console.error('[ProjectAdmin] Error refreshing assets:', err);
    }
  };

  const handleGenerateMockData = async () => {
    if (!currentUser) return;

    setGeneratingMocks(true);
    setMockMessage('');

    try {
      const mockAnalyses = generateMockAnalyses(projectId, currentUser.uid);

      let successCount = 0;
      for (const analysisData of mockAnalyses) {
        try {
          await resourcesService.create(analysisData);
          successCount++;
        } catch (err) {
          console.error('[ProjectAdmin] Error creating mock resource:', err);
        }
      }

      setMockMessage(`✓ Generated ${successCount} mock analysis resources`);
      setTimeout(() => setMockMessage(''), 5000);
    } catch (err: any) {
      console.error('[ProjectAdmin] Error generating mock data:', err);
      setMockMessage(`✗ Error: ${err.message}`);
    } finally {
      setGeneratingMocks(false);
    }
  };

  const handleDeleteStory = async (storyId: string, storyTitle: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${storyTitle}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await storiesService.delete(storyId, projectId);
      // Refresh the stories list
      const projectStories = await storiesService.getProjectStories(projectId);
      setStories(projectStories);
    } catch (err) {
      console.error('[ProjectAdmin] Error deleting story:', err);
      alert('Failed to delete story. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <nav className="bg-gray-800 border-b border-gray-700">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-gray-400 hover:text-white transition-colors">
              ← Back to Projects
            </Link>
            <h1 className="text-2xl font-bold">Project Admin</h1>
          </div>
          <span className="text-gray-400 text-sm">{currentUser?.email}</span>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Admin Panel</h2>
          <p className="text-gray-400">Project ID: {projectId}</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Link
            to={`/project/${projectId}/pool`}
            className="bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-gray-600 transition-colors block group"
          >
            <h3 className="text-xl font-bold mb-2 group-hover:text-blue-400 transition-colors">
              📦 Resource Pool
            </h3>
            <p className="text-gray-400 text-sm">
              View and manage all imported resources
            </p>
          </Link>

          <Link
            to={`/project/${projectId}/editor`}
            className="bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-gray-600 transition-colors block group"
          >
            <h3 className="text-xl font-bold mb-2 group-hover:text-blue-400 transition-colors">
              ✏️ Create New Story
            </h3>
            <p className="text-gray-400 text-sm">
              Start creating a new story presentation
            </p>
          </Link>
        </div>

        {/* Story List */}
        <div className="mb-8">
          <h3 className="text-2xl font-bold mb-4">Your Stories</h3>
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            {loadingStories ? (
              <div className="p-6 text-center text-gray-400">
                <div className="inline-block w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                <p>Loading stories...</p>
              </div>
            ) : stories.length === 0 ? (
              <div className="p-6 text-center text-gray-400">
                <p className="mb-2">No stories yet</p>
                <p className="text-sm">Click "Create New Story" to get started</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-700">
                {stories.map((story) => (
                  <div
                    key={story.id}
                    className="flex items-center justify-between p-4 hover:bg-gray-750 transition-colors group"
                  >
                    <Link
                      to={`/project/${projectId}/editor/${story.id}`}
                      className="flex-1 min-w-0 flex items-center justify-between"
                    >
                      <div className="flex-1 min-w-0">
                        <h4 className="text-white font-medium group-hover:text-blue-400 transition-colors truncate">
                          {story.title}
                        </h4>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs text-gray-500">
                            {story.slides?.length || 0} slides
                          </span>
                          <span className="text-xs text-gray-500">•</span>
                          <span className="text-xs text-gray-500">
                            Updated {new Date(story.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                        {story.description && (
                          <p className="text-sm text-gray-400 mt-1 truncate">{story.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <span className="text-gray-400 group-hover:text-blue-400 transition-colors">
                          →
                        </span>
                      </div>
                    </Link>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDeleteStory(story.id, story.title);
                      }}
                      className="ml-4 px-3 py-1 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors"
                      title="Delete story"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Import Panel */}
        <div className="mb-8">
          <h3 className="text-2xl font-bold mb-4">Import Resources</h3>
          <AdminImportPanel projectId={projectId} />
        </div>

        {/* Upload Assets */}
        <div className="mb-8">
          <h3 className="text-2xl font-bold mb-4">Upload Assets</h3>
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <AssetUpload projectId={projectId} onUploadComplete={handleUploadComplete} />
          </div>

          {/* Uploaded Assets List */}
          <div className="mt-4 bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h4 className="text-lg font-semibold mb-4">Uploaded Assets ({uploadedAssets.length})</h4>

            {loadingAssets ? (
              <div className="text-center text-gray-400 py-4">
                <div className="inline-block w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                <p>Loading assets...</p>
              </div>
            ) : uploadedAssets.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">
                No assets uploaded yet. Upload files above to get started.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {uploadedAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="bg-gray-750 rounded-lg overflow-hidden border border-gray-600 hover:border-gray-500 transition-colors"
                  >
                    {/* Thumbnail/Preview */}
                    <div className="aspect-square bg-gray-700 flex items-center justify-center overflow-hidden">
                      {asset.type === 'image' && asset.thumbnailUrl ? (
                        <img
                          src={asset.thumbnailUrl}
                          alt={asset.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-gray-500 text-center p-2">
                          <svg
                            className="w-12 h-12 mx-auto mb-1"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                            />
                          </svg>
                          <span className="text-xs">{asset.metadata?.fileType || 'File'}</span>
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="p-2">
                      <p className="text-xs text-white truncate" title={asset.title}>
                        {asset.title}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {asset.metadata?.fileSize
                          ? `${(asset.metadata.fileSize / 1024).toFixed(1)} KB`
                          : 'Unknown size'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Developer Tools */}
        <div className="mb-8">
          <h3 className="text-2xl font-bold mb-4">Developer Tools</h3>
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <p className="text-gray-400 text-sm mb-4">
              Generate mock analysis data for testing the story editor
            </p>
            <button
              onClick={handleGenerateMockData}
              disabled={generatingMocks}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generatingMocks ? 'Generating...' : '🎲 Generate Mock Analyses'}
            </button>
            {mockMessage && (
              <p className={`text-sm mt-2 ${mockMessage.startsWith('✓') ? 'text-green-400' : 'text-red-400'}`}>
                {mockMessage}
              </p>
            )}
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-500/10 border border-blue-500 text-blue-400 px-4 py-3 rounded">
          <p className="font-medium">💡 Getting Started</p>
          <p className="text-sm mt-1">
            Import resources from external tools, then use the Resource Pool to manage them and the Story Editor to create presentations.
          </p>
        </div>
      </div>
    </div>
  );
}
