import { useParams, Link } from 'react-router-dom';
import { ResourcePool as ResourcePoolComponent } from '@/components/ResourcePool';
import { useResources } from '@/hooks/useResources';

export function ResourcePool() {
  const { projectId } = useParams<{ projectId: string }>();
  const { resources, loading, error, deleteResource } = useResources(projectId);

  const handleDelete = async (resourceId: string) => {
    if (!confirm('Are you sure you want to delete this resource?')) {
      return;
    }

    try {
      await deleteResource(resourceId);
    } catch (err) {
      alert('Failed to delete resource');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <Link
                to={`/projects/${projectId}/admin`}
                className="text-sm text-gray-600 hover:text-gray-900 mb-1 inline-block"
              >
                ← Back to Admin
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">Resource Pool</h1>
              <p className="text-sm text-gray-600 mt-1">
                Browse, search, and manage your imported resources
              </p>
            </div>
            <div className="flex gap-3">
              <Link
                to={`/projects/${projectId}/admin`}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Import More
              </Link>
              <Link
                to={`/projects/${projectId}/editor`}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Create Story
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="h-[calc(100vh-128px)]">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading resources...</p>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <p className="text-red-600 mb-4">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
              >
                Retry
              </button>
            </div>
          </div>
        ) : (
          <ResourcePoolComponent resources={resources} onDelete={handleDelete} />
        )}
      </div>
    </div>
  );
}
