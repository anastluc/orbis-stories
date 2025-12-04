import type { ExternalAdapter, RawData, AnalysisResult } from '@/types';

/**
 * PolisORBIS API Adapter
 * Fetches conversation data and analysis from PolisORBIS platform via backend proxy
 * Backend API: http://localhost:5000/api/polis/
 */
class PolisORBISAdapter implements ExternalAdapter {
  private backendUrl: string;

  constructor(backendUrl: string = 'http://localhost:5000/api/polis') {
    this.backendUrl = backendUrl;
  }

  /**
   * Fetch all data for a conversation (uses single backend endpoint)
   */
  private async fetchFullData(conversationId: string | number): Promise<{
    conversation: any;
    comments: any;
    math: any;
  }> {
    const url = `${this.backendUrl}/full/${conversationId}`;
    console.log(`[PolisORBISAdapter] Fetching full data from backend: ${url}`);

    const response = await fetch(url);
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.message || `Failed to fetch data: ${response.statusText}`);
    }

    return response.json();
  }

  async fetchRaw(conversationId: string | number): Promise<RawData> {
    console.log(`[PolisORBISAdapter] Fetching raw data for conversation: ${conversationId}`);

    try {
      // Fetch all data from backend in a single request
      const { conversation: conversationData, comments: commentsData, math: mathData } =
        await this.fetchFullData(conversationId);

      // Extract conversation metadata
      const conversation = Array.isArray(conversationData)
        ? conversationData[0]
        : conversationData;

      // Process comments
      const comments = Array.isArray(commentsData) ? commentsData : [];

      // Process math/PCA data for clusters (may be null if not available)
      const clusters = mathData?.consensus?.repness || [];

      return {
        id: conversationId,
        conversationId: conversationId.toString(),
        title: conversation?.topic || `PolisORBIS Conversation ${conversationId}`,
        description: conversation?.description || '',
        url: conversation?.url || `https://polisorbis.copernicani.it/c/${conversationId}`,

        // Conversation metadata
        conversation: {
          ...conversation,
          participant_count: conversation?.participant_count || 0,
          created: conversation?.created,
          modified: conversation?.modified,
          owner: conversation?.owner,
        },

        // Comments/statements
        comments: comments.map((comment: any) => ({
          id: comment.tid,
          text: comment.txt,
          author: comment.pid,
          created: comment.created,
          moderation: comment.mod,
          agreeCount: comment.agree_count || 0,
          disagreeCount: comment.disagree_count || 0,
          passCount: comment.pass_count || 0,
          votingPatterns: comment.voting_patterns,
        })),

        // Math/PCA analysis data
        mathData: mathData
          ? {
              consensusComments: mathData.repness || [],
              groupClusters: mathData['group-clusters'] || [],
              groupVotes: mathData['group-votes'] || [],
              groupAwareness: mathData['group-awareness'] || [],
              baseClusteringData: mathData['base-clusters'] || [],
            }
          : null,

        // Clusters (from PCA data)
        clusters: clusters.map((cluster: any, index: number) => ({
          id: cluster.gid || `cluster-${index}`,
          groupId: cluster.gid,
          name: cluster.name || `Group ${index + 1}`,
          size: cluster.n_members || 0,
          members: cluster.members || [],
          repness: cluster.repness,
        })),

        // Metadata
        metadata: {
          source: 'PolisORBIS',
          conversationId: conversationId.toString(),
          fetchedAt: new Date().toISOString(),
          totalComments: comments.length,
          totalClusters: clusters.length,
          participantCount: conversation?.participant_count || 0,
        },

        createdAt: conversation?.created || new Date().toISOString(),
      };
    } catch (error) {
      console.error('[PolisORBISAdapter] Error fetching data:', error);
      throw new Error(
        `Failed to fetch PolisORBIS data for conversation ${conversationId}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async fetchAnalysis(conversationId: string | number, options?: any): Promise<AnalysisResult> {
    console.log(`[PolisORBISAdapter] Fetching analysis for conversation: ${conversationId}`, options);

    try {
      // Fetch all data from backend
      const { conversation: conversationData, comments: commentsData, math: mathData } =
        await this.fetchFullData(conversationId);

      const conversation = Array.isArray(conversationData)
        ? conversationData[0]
        : conversationData;
      const comments = Array.isArray(commentsData) ? commentsData : [];

      // Extract consensus information
      const consensusComments = mathData?.repness || [];
      const groupClusters = mathData?.['group-clusters'] || [];

      // Calculate consensus vs divisive statements
      const commentStats = comments.map((comment: any) => {
        const total = (comment.agree_count || 0) + (comment.disagree_count || 0) + (comment.pass_count || 0);
        const agreePercent = total > 0 ? (comment.agree_count || 0) / total : 0;
        const disagreePercent = total > 0 ? (comment.disagree_count || 0) / total : 0;

        return {
          id: comment.tid,
          text: comment.txt,
          agreePercent,
          disagreePercent,
          total,
          isConsensus: agreePercent > 0.7 || disagreePercent > 0.7,
          isDivisive: Math.abs(agreePercent - disagreePercent) < 0.2,
        };
      });

      const consensusStatements = commentStats
        .filter((s: any) => s.isConsensus && s.total > 5)
        .slice(0, 5)
        .map((s: any) => `"${s.text}" - ${(s.agreePercent * 100).toFixed(0)}% agreement`);

      const divisiveStatements = commentStats
        .filter((s: any) => s.isDivisive && s.total > 5)
        .slice(0, 5)
        .map((s: any) => `"${s.text}" - ${(s.agreePercent * 100).toFixed(0)}% vs ${(s.disagreePercent * 100).toFixed(0)}%`);

      // Extract cluster information
      const clusters = (mathData?.consensus?.repness || []).map((cluster: any, index: number) => ({
        id: cluster.gid || `cluster-${index}`,
        name: cluster.name || `Group ${index + 1}`,
        size: cluster.n_members || 0,
        characteristics: [], // Could be enriched from group-awareness data
        keyStatements: [], // Could be extracted from repness data
      }));

      // Calculate overall sentiment from agree/disagree ratios
      const totalAgree = comments.reduce((sum: number, c: any) => sum + (c.agree_count || 0), 0);
      const totalDisagree = comments.reduce((sum: number, c: any) => sum + (c.disagree_count || 0), 0);
      const totalPass = comments.reduce((sum: number, c: any) => sum + (c.pass_count || 0), 0);
      const totalVotes = totalAgree + totalDisagree + totalPass;

      const sentiment = {
        positive: totalVotes > 0 ? totalAgree / totalVotes : 0,
        negative: totalVotes > 0 ? totalDisagree / totalVotes : 0,
        neutral: totalVotes > 0 ? totalPass / totalVotes : 0,
      };

      // Calculate consensus level
      const consensusScore = consensusStatements.length / Math.max(comments.length, 1);
      const consensusLevel =
        consensusScore > 0.5 ? 'high' : consensusScore > 0.25 ? 'moderate' : 'low';

      // Calculate polarization (based on number of clusters and divisive statements)
      const polarization = Math.min(
        (divisiveStatements.length / Math.max(comments.length, 1)) * 2,
        1
      );

      return {
        summary: `Analysis of PolisORBIS conversation "${conversation?.topic || conversationId}": ${comments.length} comments, ${conversation?.participant_count || 0} participants, ${clusters.length} opinion groups identified.`,

        sentiment,

        consensus: {
          level: consensusLevel,
          score: consensusScore,
          consensusStatements,
          divisiveStatements,
        },

        clusterAnalysis: {
          numberOfClusters: clusters.length,
          diversity: clusters.length > 0 ? Math.min(clusters.length / 5, 1) : 0,
          polarization,
          clusters,
        },

        participation: {
          totalVotes,
          uniqueParticipants: conversation?.participant_count || 0,
          averageVotesPerPerson: conversation?.participant_count > 0
            ? totalVotes / conversation.participant_count
            : 0,
          totalComments: comments.length,
          averageCommentsPerParticipant: conversation?.participant_count > 0
            ? comments.length / conversation.participant_count
            : 0,
        },

        // Include raw math data for advanced use
        rawMathData: mathData,
      };
    } catch (error) {
      console.error('[PolisORBISAdapter] Error fetching analysis:', error);
      throw new Error(
        `Failed to fetch analysis for conversation ${conversationId}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async fetchBulk(conversationIds: (string | number)[]): Promise<RawData[]> {
    console.log(`[PolisORBISAdapter] Fetching bulk data for ${conversationIds.length} conversations`);

    // Fetch all conversations in parallel, but handle individual failures gracefully
    const results = await Promise.allSettled(
      conversationIds.map((id) => this.fetchRaw(id))
    );

    const successfulResults: RawData[] = [];
    const failedIds: (string | number)[] = [];

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successfulResults.push(result.value);
      } else {
        console.error(
          `[PolisORBISAdapter] Failed to fetch conversation ${conversationIds[index]}:`,
          result.reason
        );
        failedIds.push(conversationIds[index]);
      }
    });

    if (failedIds.length > 0) {
      console.warn(
        `[PolisORBISAdapter] Failed to fetch ${failedIds.length} out of ${conversationIds.length} conversations:`,
        failedIds
      );
    }

    console.log(
      `[PolisORBISAdapter] Successfully fetched ${successfulResults.length} out of ${conversationIds.length} conversations`
    );

    return successfulResults;
  }
}

// Export singleton instance
export const polisOrbisAdapter = new PolisORBISAdapter();
