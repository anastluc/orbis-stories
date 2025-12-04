import { useState, useMemo } from 'react';
import type { Resource, ResourceSource } from '@/types';

interface ResourcePoolProps {
  resources: Resource[];
  onDelete?: (resourceId: string) => void;
}

const SOURCE_COLORS: Record<ResourceSource, string> = {
  BCause: 'bg-blue-100 text-blue-800',
  DR: 'bg-green-100 text-green-800',
  PolisORBIS: 'bg-purple-100 text-purple-800',
  uploaded: 'bg-gray-100 text-gray-800',
};

export function ResourcePool({ resources, onDelete }: ResourcePoolProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedSource, setSelectedSource] = useState<ResourceSource | 'all'>('all');

  // Get all unique tags from resources
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    resources.forEach((resource) => {
      resource.tags.forEach((tag) => tagSet.add(tag));
    });
    return Array.from(tagSet).sort();
  }, [resources]);

  // Filter resources based on search, tags, and source
  const filteredResources = useMemo(() => {
    return resources.filter((resource) => {
      // Search filter
      const matchesSearch =
        searchQuery === '' ||
        resource.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        resource.description?.toLowerCase().includes(searchQuery.toLowerCase());

      // Tag filter
      const matchesTags =
        selectedTags.length === 0 || selectedTags.some((tag) => resource.tags.includes(tag));

      // Source filter
      const matchesSource = selectedSource === 'all' || resource.source === selectedSource;

      return matchesSearch && matchesTags && matchesSource;
    });
  }, [resources, searchQuery, selectedTags, selectedSource]);

  const handleDragStart = (e: React.DragEvent, resource: Resource) => {
    e.dataTransfer.setData('application/json', JSON.stringify(resource));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search and Filters */}
      <div className="border-b bg-white p-4 space-y-4">
        {/* Search */}
        <div>
          <input
            type="text"
            placeholder="Search resources..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Source Filter */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setSelectedSource('all')}
            className={`px-3 py-1 rounded-full text-sm font-medium transition ${
              selectedSource === 'all'
                ? 'bg-gray-800 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All Sources
          </button>
          {(['BCause', 'DR', 'PolisORBIS', 'uploaded'] as ResourceSource[]).map((source) => (
            <button
              key={source}
              onClick={() => setSelectedSource(source)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                selectedSource === source
                  ? 'bg-gray-800 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {source}
            </button>
          ))}
        </div>

        {/* Tag Filter */}
        {allTags.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Filter by Tags</h3>
            <div className="flex gap-2 flex-wrap">
              {allTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1 rounded-full text-sm transition ${
                    selectedTags.includes(tag)
                      ? 'bg-blue-500 text-white'
                      : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Results Count */}
      <div className="px-4 py-2 bg-gray-50 border-b">
        <p className="text-sm text-gray-600">
          Showing {filteredResources.length} of {resources.length} resources
        </p>
      </div>

      {/* Resource Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        {filteredResources.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">
              {resources.length === 0
                ? 'No resources yet. Import some data to get started.'
                : 'No resources match your filters.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredResources.map((resource) => (
              <div
                key={resource.id}
                draggable
                onDragStart={(e) => handleDragStart(e, resource)}
                className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-lg transition cursor-move"
              >
                {/* Source Badge */}
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      SOURCE_COLORS[resource.source]
                    }`}
                  >
                    {resource.source}
                  </span>
                  <span className="text-xs text-gray-500">{resource.type}</span>
                </div>

                {/* Thumbnail */}
                {resource.thumbnailUrl && (
                  <div className="mb-3 h-32 bg-gray-100 rounded overflow-hidden">
                    <img
                      src={resource.thumbnailUrl}
                      alt={resource.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Title */}
                <h3 className="font-medium text-gray-900 mb-1 line-clamp-2">{resource.title}</h3>

                {/* Description */}
                {resource.description && (
                  <p className="text-sm text-gray-600 mb-2 line-clamp-2">{resource.description}</p>
                )}

                {/* Tags */}
                {resource.tags.length > 0 && (
                  <div className="flex gap-1 flex-wrap mb-2">
                    {resource.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Metadata */}
                <div className="text-xs text-gray-500 mt-2 pt-2 border-t">
                  <p>ID: {resource.sourceId}</p>
                  <p>Created: {new Date(resource.createdAt).toLocaleDateString()}</p>
                </div>

                {/* Actions */}
                {onDelete && (
                  <div className="mt-3 pt-3 border-t flex gap-2">
                    <button
                      onClick={() => onDelete(resource.id)}
                      className="text-xs text-red-600 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
