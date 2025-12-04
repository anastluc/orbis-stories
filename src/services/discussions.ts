import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { ResourceSource } from '@/types';
import { bcauseAdapter } from '@/adapters/bcause';
import { drAdapter } from '@/adapters/democratic-reflection';

export interface AnalysisType {
  type: string;
  label: string;
  status: 'available' | 'fetching' | 'fetched';
  resourceId?: string; // Firestore resource ID once fetched
}

export interface LoadedDiscussion {
  id: string; // Firestore document ID
  source: ResourceSource;
  sourceId: string; // External ID (discussion/conversation/experiment ID)
  title: string;
  projectId: string;
  availableAnalyses: AnalysisType[];
  createdAt: string;
  updatedAt: string;
}

const PROJECTS_COLLECTION = 'projects';

/**
 * Convert BCause widget names to user-friendly labels
 */
function getBCauseWidgetLabel(widgetType: string): string {
  const labels: Record<string, string> = {
    alternate_clustering: 'Alternate Clustering',
    analytics: 'Analytics',
    discussionThemes: 'Discussion Themes',
    discussion_highlights: 'Discussion Highlights',
    document_clustering_posts: 'Document Clustering (Posts)',
    document_clustering_transcripts: 'Document Clustering (Transcripts)',
    engagement_data: 'Engagement Data',
    local_policy_recommendations: 'Local Policy Recommendations',
    posts_argument_mining: 'Posts Argument Mining',
    summary: 'Summary',
    transcript_argument_mining: 'Transcript Argument Mining',
  };

  return labels[widgetType] || widgetType;
}

/**
 * Get analysis types available for each source
 * For BCause, this returns default analyses - use fetchAvailableAnalyses for actual widgets
 */
export function getAvailableAnalysesForSource(source: ResourceSource): AnalysisType[] {
  switch (source) {
    case 'BCause':
      // Default list - will be replaced by actual widgets from API
      return [
        { type: 'summary', label: 'Summary', status: 'available' },
        { type: 'themes', label: 'Themes', status: 'available' },
        { type: 'sentiment', label: 'Sentiment Analysis', status: 'available' },
        { type: 'top-contributions', label: 'Top Contributions', status: 'available' },
        { type: 'participation-stats', label: 'Participation Stats', status: 'available' },
      ];
    case 'PolisORBIS':
      return [
        { type: 'opinion-groups', label: 'Opinion Groups', status: 'available' },
        { type: 'comment-analysis', label: 'Comment Analysis', status: 'available' },
        { type: 'voting-patterns', label: 'Voting Patterns', status: 'available' },
        { type: 'consensus-items', label: 'Consensus Items', status: 'available' },
      ];
    case 'DR':
      return [
        { type: 'event-timeline', label: 'Event Timeline', status: 'available' },
        { type: 'participant-analysis', label: 'Participant Analysis', status: 'available' },
        { type: 'deliberation-quality', label: 'Deliberation Quality', status: 'available' },
      ];
    default:
      return [];
  }
}

/**
 * Fetch available analyses from the external API
 * For BCause, fetches actual widgets from the analysis endpoint
 * For DR, fetches available files
 */
async function fetchAvailableAnalyses(source: ResourceSource, sourceId: string): Promise<AnalysisType[]> {
  if (source === 'BCause') {
    try {
      const analysis = await bcauseAdapter.fetchWidgetsAnalysis(sourceId);
      return analysis.widgets.map((widget) => ({
        type: widget,
        label: getBCauseWidgetLabel(widget),
        status: 'available' as const,
      }));
    } catch (error) {
      console.error('[discussionsService] Error fetching BCause widgets, using defaults:', error);
      return getAvailableAnalysesForSource(source);
    }
  }

  if (source === 'DR') {
    try {
      // Fetch available files for DR event
      const availableFiles = drAdapter.getAvailableFiles();
      return availableFiles.map((filename) => ({
        type: filename,
        label: drAdapter.getFileLabel(filename),
        status: 'available' as const,
      }));
    } catch (error) {
      console.error('[discussionsService] Error fetching DR files, using defaults:', error);
      return getAvailableAnalysesForSource(source);
    }
  }

  return getAvailableAnalysesForSource(source);
}

/**
 * Convert Firestore document to LoadedDiscussion
 */
function convertToDiscussion(id: string, data: any): LoadedDiscussion {
  return {
    id,
    source: data.source,
    sourceId: data.sourceId,
    title: data.title,
    projectId: data.projectId,
    availableAnalyses: data.availableAnalyses || [],
    createdAt:
      data.createdAt instanceof Timestamp
        ? data.createdAt.toDate().toISOString()
        : data.createdAt || new Date().toISOString(),
    updatedAt:
      data.updatedAt instanceof Timestamp
        ? data.updatedAt.toDate().toISOString()
        : data.updatedAt || new Date().toISOString(),
  };
}

export const discussionsService = {
  /**
   * Get all discussions for a project
   */
  async getProjectDiscussions(projectId: string): Promise<LoadedDiscussion[]> {
    console.log(`[discussionsService] Fetching discussions for project: ${projectId}`);

    try {
      const discussionsRef = collection(db, PROJECTS_COLLECTION, projectId, 'discussions');
      const querySnapshot = await getDocs(discussionsRef);

      const discussions = querySnapshot.docs.map((doc) => convertToDiscussion(doc.id, doc.data()));

      console.log(`[discussionsService] Fetched ${discussions.length} discussions`);
      return discussions;
    } catch (error) {
      console.error('[discussionsService] Error fetching discussions:', error);
      throw error;
    }
  },

  /**
   * Get discussions grouped by source
   */
  async getDiscussionsBySource(projectId: string): Promise<Record<ResourceSource, LoadedDiscussion[]>> {
    const discussions = await this.getProjectDiscussions(projectId);

    return discussions.reduce((acc, discussion) => {
      if (!acc[discussion.source]) {
        acc[discussion.source] = [];
      }
      acc[discussion.source].push(discussion);
      return acc;
    }, {} as Record<ResourceSource, LoadedDiscussion[]>);
  },

  /**
   * Add a new discussion
   */
  async addDiscussion(
    projectId: string,
    source: ResourceSource,
    sourceId: string,
    title: string
  ): Promise<string> {
    console.log(`[discussionsService] Adding discussion: ${sourceId} from ${source}`);

    try {
      const discussionRef = doc(
        db,
        PROJECTS_COLLECTION,
        projectId,
        'discussions',
        `${source}-${sourceId}`
      );

      // Fetch actual available analyses from the API
      const availableAnalyses = await fetchAvailableAnalyses(source, sourceId);

      const discussionData = {
        source,
        sourceId,
        title,
        projectId,
        availableAnalyses,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(discussionRef, discussionData);

      console.log('[discussionsService] Discussion added:', discussionRef.id);
      return discussionRef.id;
    } catch (error) {
      console.error('[discussionsService] Error adding discussion:', error);
      throw error;
    }
  },

  /**
   * Update analysis status
   */
  async updateAnalysisStatus(
    projectId: string,
    discussionId: string,
    analysisType: string,
    status: 'available' | 'fetching' | 'fetched',
    resourceId?: string
  ): Promise<void> {
    console.log(
      `[discussionsService] Updating analysis ${analysisType} status to ${status} for discussion ${discussionId}`
    );

    try {
      const discussionRef = doc(db, PROJECTS_COLLECTION, projectId, 'discussions', discussionId);
      const discussionSnap = await getDoc(discussionRef);

      if (!discussionSnap.exists()) {
        throw new Error(`Discussion ${discussionId} not found`);
      }

      const discussion = discussionSnap.data();
      const updatedAnalyses = discussion.availableAnalyses.map((analysis: AnalysisType) => {
        if (analysis.type === analysisType) {
          // Only include resourceId if it's defined (Firestore doesn't allow undefined values)
          const updated: AnalysisType = { ...analysis, status };
          if (resourceId !== undefined) {
            updated.resourceId = resourceId;
          }
          return updated;
        }
        return analysis;
      });

      await setDoc(
        discussionRef,
        {
          availableAnalyses: updatedAnalyses,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      console.log('[discussionsService] Analysis status updated');
    } catch (error) {
      console.error('[discussionsService] Error updating analysis status:', error);
      throw error;
    }
  },

  /**
   * Delete a discussion
   */
  async deleteDiscussion(projectId: string, discussionId: string): Promise<void> {
    console.log(`[discussionsService] Deleting discussion: ${discussionId}`);

    try {
      await deleteDoc(doc(db, PROJECTS_COLLECTION, projectId, 'discussions', discussionId));
      console.log('[discussionsService] Discussion deleted');
    } catch (error) {
      console.error('[discussionsService] Error deleting discussion:', error);
      throw error;
    }
  },
};
