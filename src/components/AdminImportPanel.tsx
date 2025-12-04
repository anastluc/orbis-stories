import { useState, useEffect } from 'react';
import { polisOrbisAdapter } from '@/adapters/polis-orbis';
import { bcauseAdapter } from '@/adapters/bcause';
import { drAdapter } from '@/adapters/democratic-reflection';
import { resourcesService } from '@/services/resources';
import { projectsService } from '@/services/projects';
import {
  discussionsService,
  getAvailableAnalysesForSource,
  type LoadedDiscussion,
  type AnalysisType,
} from '@/services/discussions';
import { useAuth } from '@/contexts/AuthContext';
import type { ResourceSource } from '@/types';

interface AdminImportPanelProps {
  projectId: string;
}

export function AdminImportPanel({ projectId }: AdminImportPanelProps) {
  const { currentUser } = useAuth();
  const [discussions, setDiscussions] = useState<LoadedDiscussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedSources, setExpandedSources] = useState<Set<ResourceSource>>(new Set(['BCause']));
  const [expandedDiscussions, setExpandedDiscussions] = useState<Set<string>>(new Set());

  // Load existing discussions
  useEffect(() => {
    if (!projectId) return;

    const loadDiscussions = async () => {
      try {
        const loaded = await discussionsService.getProjectDiscussions(projectId);
        setDiscussions(loaded);
      } catch (error) {
        console.error('[AdminImportPanel] Error loading discussions:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDiscussions();
  }, [projectId]);

  const toggleSource = (source: ResourceSource) => {
    setExpandedSources((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(source)) {
        newSet.delete(source);
      } else {
        newSet.add(source);
      }
      return newSet;
    });
  };

  const toggleDiscussion = (discussionId: string) => {
    setExpandedDiscussions((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(discussionId)) {
        newSet.delete(discussionId);
      } else {
        newSet.add(discussionId);
      }
      return newSet;
    });
  };

  const getDiscussionsBySource = (source: ResourceSource) => {
    return discussions.filter((d) => d.source === source);
  };

  const refreshDiscussions = async () => {
    const loaded = await discussionsService.getProjectDiscussions(projectId);
    setDiscussions(loaded);
  };

  if (loading) {
    return (
      <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-400">Loading discussions...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700">
      <div className="p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Data Sources</h2>
        <p className="text-sm text-gray-400 mb-6">
          Load discussions and fetch specific analyses to add to your resource pool.
        </p>

        <div className="space-y-2">
          {/* BCause */}
          <SourceTreeNode
            source="BCause"
            expanded={expandedSources.has('BCause')}
            onToggle={() => toggleSource('BCause')}
            discussions={getDiscussionsBySource('BCause')}
            expandedDiscussions={expandedDiscussions}
            onToggleDiscussion={toggleDiscussion}
            projectId={projectId}
            currentUser={currentUser}
            onRefresh={refreshDiscussions}
          />

          {/* PolisORBIS */}
          <SourceTreeNode
            source="PolisORBIS"
            expanded={expandedSources.has('PolisORBIS')}
            onToggle={() => toggleSource('PolisORBIS')}
            discussions={getDiscussionsBySource('PolisORBIS')}
            expandedDiscussions={expandedDiscussions}
            onToggleDiscussion={toggleDiscussion}
            projectId={projectId}
            currentUser={currentUser}
            onRefresh={refreshDiscussions}
          />

          {/* DR */}
          <SourceTreeNode
            source="DR"
            expanded={expandedSources.has('DR')}
            onToggle={() => toggleSource('DR')}
            discussions={getDiscussionsBySource('DR')}
            expandedDiscussions={expandedDiscussions}
            onToggleDiscussion={toggleDiscussion}
            projectId={projectId}
            currentUser={currentUser}
            onRefresh={refreshDiscussions}
          />
        </div>
      </div>
    </div>
  );
}

interface SourceTreeNodeProps {
  source: ResourceSource;
  expanded: boolean;
  onToggle: () => void;
  discussions: LoadedDiscussion[];
  expandedDiscussions: Set<string>;
  onToggleDiscussion: (id: string) => void;
  projectId: string;
  currentUser: any;
  onRefresh: () => Promise<void>;
}

function SourceTreeNode({
  source,
  expanded,
  onToggle,
  discussions,
  expandedDiscussions,
  onToggleDiscussion,
  projectId,
  currentUser,
  onRefresh,
}: SourceTreeNodeProps) {
  const [showAddForm, setShowAddForm] = useState(false);

  return (
    <div className="border border-gray-700 rounded-lg">
      {/* Source Header */}
      <div className="flex items-center justify-between p-3 bg-gray-750 hover:bg-gray-700 cursor-pointer transition-colors"
        onClick={onToggle}
      >
        <div className="flex items-center gap-2">
          <button className="text-gray-400 hover:text-white w-5 h-5 flex items-center justify-center">
            {expanded ? '−' : '+'}
          </button>
          <span className="font-medium text-white">{source}</span>
          <span className="text-xs text-gray-500">({discussions.length})</span>
        </div>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div className="p-3 space-y-2 bg-gray-800">
          {discussions.map((discussion) => (
            <DiscussionTreeNode
              key={discussion.id}
              discussion={discussion}
              expanded={expandedDiscussions.has(discussion.id)}
              onToggle={() => onToggleDiscussion(discussion.id)}
              projectId={projectId}
              currentUser={currentUser}
              onRefresh={onRefresh}
            />
          ))}

          {/* Add New Discussion Button */}
          {showAddForm ? (
            <AddDiscussionForm
              source={source}
              projectId={projectId}
              currentUser={currentUser}
              onCancel={() => setShowAddForm(false)}
              onAdded={() => {
                setShowAddForm(false);
                onRefresh();
              }}
            />
          ) : (
            <button
              onClick={() => setShowAddForm(true)}
              className="w-full flex items-center gap-2 p-2 text-sm text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
            >
              <span className="w-5 h-5 flex items-center justify-center">+</span>
              <span>Add {source === 'PolisORBIS' ? 'Conversation' : source === 'DR' ? 'Experiment' : 'Discussion'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface DiscussionTreeNodeProps {
  discussion: LoadedDiscussion;
  expanded: boolean;
  onToggle: () => void;
  projectId: string;
  currentUser: any;
  onRefresh: () => Promise<void>;
}

function DiscussionTreeNode({
  discussion,
  expanded,
  onToggle,
  projectId,
  currentUser,
  onRefresh,
}: DiscussionTreeNodeProps) {
  return (
    <div className="border border-gray-700 rounded bg-gray-750">
      {/* Discussion Header */}
      <div
        className="flex items-center justify-between p-2 hover:bg-gray-700 cursor-pointer transition-colors"
        onClick={onToggle}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <button className="text-gray-400 hover:text-white w-5 h-5 flex items-center justify-center flex-shrink-0">
            {expanded ? '−' : '+'}
          </button>
          <span className="text-sm text-white truncate">{discussion.title}</span>
          <span className="text-xs text-gray-500 flex-shrink-0">({discussion.sourceId})</span>
        </div>
      </div>

      {/* Analyses List */}
      {expanded && (
        <div className="px-3 py-2 space-y-1 bg-gray-800">
          {discussion.availableAnalyses.map((analysis) => (
            <AnalysisItem
              key={analysis.type}
              analysis={analysis}
              discussion={discussion}
              projectId={projectId}
              currentUser={currentUser}
              onRefresh={onRefresh}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface AnalysisItemProps {
  analysis: AnalysisType;
  discussion: LoadedDiscussion;
  projectId: string;
  currentUser: any;
  onRefresh: () => Promise<void>;
}

function AnalysisItem({ analysis, discussion, projectId, currentUser, onRefresh }: AnalysisItemProps) {
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');

  const handleFetch = async () => {
    if (!currentUser) return;

    setFetching(true);
    setError('');

    try {
      // Update status to fetching
      await discussionsService.updateAnalysisStatus(
        projectId,
        discussion.id,
        analysis.type,
        'fetching'
      );
      await onRefresh();

      // Fetch analysis data
      let widgetData: any;
      let metadata: any = {};

      if (discussion.source === 'BCause') {
        // Fetch the full widgets analysis
        const analysisResponse = await bcauseAdapter.fetchWidgetsAnalysis(discussion.sourceId);

        // Extract the specific widget's data
        widgetData = analysisResponse.widgetsData[analysis.type];

        if (!widgetData) {
          throw new Error(`Widget "${analysis.type}" not found in analysis results`);
        }

        // Store metadata about the report
        metadata = {
          reportId: analysisResponse.reportId,
          reportStatus: analysisResponse.status,
          widgetType: analysis.type,
        };
      } else if (discussion.source === 'DR') {
        // Fetch the specific file for DR
        const filename = analysis.type; // The type is the filename (e.g., 'analysis.json')
        widgetData = await drAdapter.fetchFile(discussion.sourceId, filename);

        metadata = {
          filename: filename,
          fileType: filename.split('.').pop(),
        };
      } else if (discussion.source === 'PolisORBIS') {
        const rawData = await polisOrbisAdapter.fetchRaw(discussion.sourceId);
        const analysisResult = await polisOrbisAdapter.fetchAnalysis(discussion.sourceId);
        widgetData = getAnalysisData(analysis.type, rawData, analysisResult);
      } else {
        throw new Error(`Source ${discussion.source} not yet implemented`);
      }

      // Helper to remove undefined values
      const removeUndefined = (obj: any): any => {
        if (obj === null || obj === undefined) return null;
        if (Array.isArray(obj)) return obj.map(removeUndefined);
        if (typeof obj === 'object') {
          return Object.entries(obj).reduce((acc, [key, value]) => {
            if (value !== undefined) {
              acc[key] = removeUndefined(value);
            }
            return acc;
          }, {} as any);
        }
        return obj;
      };

      // Create resource for this specific analysis
      const resourceData = {
        projectId,
        source: discussion.source,
        sourceId: discussion.sourceId,
        type: 'analysis' as const,
        title: `${discussion.title} - ${analysis.label}`,
        description: `${analysis.label} analysis for ${discussion.title}`,
        tags: [discussion.source.toLowerCase(), 'analysis', analysis.type],
        metadata: removeUndefined({
          fetchedAt: new Date().toISOString(),
          analysisType: analysis.type,
          discussionId: discussion.id,
          ...metadata,
        }),
        raw: removeUndefined({
          analysisType: analysis.type,
          data: widgetData,
        }),
        createdBy: currentUser.uid,
      };

      const resourceId = await resourcesService.create(resourceData);

      // Update status to fetched with resource ID
      await discussionsService.updateAnalysisStatus(
        projectId,
        discussion.id,
        analysis.type,
        'fetched',
        resourceId
      );

      await onRefresh();
    } catch (err: any) {
      console.error('[AnalysisItem] Error fetching analysis:', err);
      setError(err.message || 'Failed to fetch analysis');

      // Reset status back to available
      await discussionsService.updateAnalysisStatus(
        projectId,
        discussion.id,
        analysis.type,
        'available'
      );
      await onRefresh();
    } finally {
      setFetching(false);
    }
  };

  return (
    <div className="flex items-center justify-between p-2 hover:bg-gray-700 rounded">
      <span className="text-sm text-gray-300">{analysis.label}</span>
      <div className="flex items-center gap-2">
        {error && <span className="text-xs text-red-500">{error}</span>}
        {analysis.status === 'available' && (
          <button
            onClick={handleFetch}
            disabled={fetching}
            className="px-3 py-1 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors disabled:opacity-50"
          >
            {fetching ? 'Fetching...' : 'Fetch'}
          </button>
        )}
        {analysis.status === 'fetching' && (
          <span className="px-3 py-1 text-xs bg-yellow-600 text-white rounded">Fetching...</span>
        )}
        {analysis.status === 'fetched' && (
          <span className="px-3 py-1 text-xs bg-green-600 text-white rounded flex items-center gap-1">
            ✓ Fetched
          </span>
        )}
      </div>
    </div>
  );
}

interface AddDiscussionFormProps {
  source: ResourceSource;
  projectId: string;
  currentUser: any;
  onCancel: () => void;
  onAdded: () => void;
}

function AddDiscussionForm({ source, projectId, currentUser, onCancel, onAdded }: AddDiscussionFormProps) {
  const [discussionId, setDiscussionId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discussionId.trim() || !currentUser) return;

    setLoading(true);
    setError('');

    try {
      // Verify project exists
      const project = await projectsService.getById(projectId);
      if (!project) {
        throw new Error('Project not found');
      }
      if (project.ownerId !== currentUser.uid) {
        throw new Error('You do not have permission to add discussions to this project');
      }

      // Fetch title from external API
      let title: string;
      if (source === 'BCause') {
        const rawData = await bcauseAdapter.fetchRaw(discussionId.trim());
        title = rawData.title || `BCause Discussion ${discussionId}`;
      } else if (source === 'PolisORBIS') {
        const rawData = await polisOrbisAdapter.fetchRaw(discussionId.trim());
        title = rawData.title || `PolisORBIS Conversation ${discussionId}`;
      } else if (source === 'DR') {
        const rawData = await drAdapter.fetchRaw(discussionId.trim());
        title = rawData.title || `DR Event ${discussionId}`;
      } else {
        title = `${source} ${discussionId}`;
      }

      // Add discussion
      await discussionsService.addDiscussion(projectId, source, discussionId.trim(), title);

      onAdded();
    } catch (err: any) {
      console.error('[AddDiscussionForm] Error adding discussion:', err);
      setError(err.message || 'Failed to add discussion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-3 bg-gray-700 rounded space-y-2">
      <div>
        <label className="block text-xs text-gray-400 mb-1">
          {source === 'PolisORBIS' ? 'Conversation ID' : source === 'DR' ? 'Experiment ID' : 'Discussion ID'}
        </label>
        <input
          type="text"
          value={discussionId}
          onChange={(e) => setDiscussionId(e.target.value)}
          placeholder={source === 'PolisORBIS' ? 'e.g., 7w2ycbfmdd' : 'e.g., -OdiLDbtOCwfDnvWsPN-'}
          className="w-full px-3 py-1.5 bg-gray-800 border border-gray-600 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={loading}
        />
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading || !discussionId.trim()}
          className="flex-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors disabled:opacity-50"
        >
          {loading ? 'Adding...' : 'Add'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="flex-1 px-3 py-1.5 bg-gray-600 hover:bg-gray-500 text-white text-sm rounded transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// Helper functions to extract specific analysis data
function getAnalysisDescription(type: string, analysisResult: any): string {
  switch (type) {
    case 'summary':
      return analysisResult?.summary || 'Summary analysis';
    case 'themes':
      return 'Key themes identified from the discussion';
    case 'sentiment':
      return `Sentiment: ${Math.round((analysisResult?.sentiment?.positive || 0) * 100)}% positive`;
    case 'top-contributions':
      return `${analysisResult?.topContributions?.length || 0} top contributions`;
    case 'participation-stats':
      return `${analysisResult?.participationStats?.totalContributions || 0} contributions, ${analysisResult?.participationStats?.uniqueParticipants || 0} participants`;
    case 'opinion-groups':
      return 'Opinion clusters and group analysis';
    case 'comment-analysis':
      return 'Comment text analysis and patterns';
    case 'voting-patterns':
      return 'Voting behavior and agreement patterns';
    case 'consensus-items':
      return 'Items with high consensus';
    default:
      return 'Analysis data';
  }
}

function getAnalysisMetadata(type: string, analysisResult: any): any {
  switch (type) {
    case 'sentiment':
      return { sentiment: analysisResult?.sentiment };
    case 'participation-stats':
      return { stats: analysisResult?.participationStats };
    default:
      return {};
  }
}

function getAnalysisData(type: string, rawData: any, analysisResult: any): any {
  switch (type) {
    case 'summary':
      return { summary: analysisResult?.summary };
    case 'themes':
      return { themes: analysisResult?.breakdown || [] };
    case 'sentiment':
      return { sentiment: analysisResult?.sentiment };
    case 'top-contributions':
      return { contributions: analysisResult?.topContributions || [] };
    case 'participation-stats':
      return { stats: analysisResult?.participationStats };
    case 'opinion-groups':
      return { clusters: rawData?.clusters || [] };
    case 'comment-analysis':
      return { comments: rawData?.comments || [] };
    case 'voting-patterns':
      return { votingData: rawData?.votingPatterns || [] };
    case 'consensus-items':
      return { consensusItems: rawData?.consensusItems || [] };
    default:
      return {};
  }
}
