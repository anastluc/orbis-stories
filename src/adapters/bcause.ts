import type { ExternalAdapter, RawData, AnalysisResult } from '@/types';

/**
 * BCause API Adapter
 * Fetches discussion data and analysis from BCause platform via backend proxy
 * Backend API: http://localhost:5000/api/bcause/
 */
class BCauseAdapter implements ExternalAdapter {
  private backendUrl: string;

  constructor(backendUrl: string = 'http://localhost:5000/api/bcause') {
    this.backendUrl = backendUrl;
  }

  /**
   * Fetch all data for a discussion (uses single backend endpoint)
   */
  private async fetchFullData(discussionId: string | number): Promise<{
    discussion_id: string;
    contributions: any[];
    participants: any[];
  }> {
    const url = `${this.backendUrl}/full/${discussionId}`;
    console.log(`[BCauseAdapter] Fetching full data from backend: ${url}`);

    const response = await fetch(url);
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.message || `Failed to fetch data: ${response.statusText}`);
    }

    return response.json();
  }

  async fetchRaw(discussionId: string | number): Promise<RawData> {
    console.log(`[BCauseAdapter] Fetching raw data for discussion: ${discussionId}`);

    try {
      // Fetch all data from backend in a single request
      const { discussion_id, contributions, participants } = await this.fetchFullData(discussionId);

      // Group contributions by type
      const positions = contributions.filter((c: any) => c.discussion_type === 'position');
      const argumentsFor = contributions.filter((c: any) => c.discussion_type === 'argument_for');
      const argumentsAgainst = contributions.filter((c: any) => c.discussion_type === 'argument_against');

      // Get the discussion title from the first contribution if available
      const title = positions[0]?.text || `BCause Discussion ${discussionId}`;

      return {
        id: discussionId,
        discussionId: discussion_id,
        title,

        // Structured contributions
        contributions: contributions.map((c: any) => ({
          id: c.id,
          text: c.text,
          type: c.discussion_type,
          upvotes: c.upvotes || 0,
          authorId: c.author_id,
        })),

        // Categorized by type
        positions,
        argumentsFor,
        argumentsAgainst,

        // Participants
        participants: participants.map((p: any) => ({
          id: p.id,
          pseudo: p.pseudo || p.id,
        })),

        // Metadata
        metadata: {
          source: 'BCause',
          discussionId: discussion_id,
          fetchedAt: new Date().toISOString(),
          totalContributions: contributions.length,
          totalParticipants: participants.length,
          positionsCount: positions.length,
          argumentsForCount: argumentsFor.length,
          argumentsAgainstCount: argumentsAgainst.length,
        },

        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('[BCauseAdapter] Error fetching data:', error);
      throw new Error(
        `Failed to fetch BCause data for discussion ${discussionId}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async fetchAnalysis(discussionId: string | number, options?: any): Promise<AnalysisResult> {
    console.log(`[BCauseAdapter] Fetching analysis for discussion: ${discussionId}`, options);

    try {
      // Fetch full data
      const { contributions, participants } = await this.fetchFullData(discussionId);

      // Analyze contributions
      const positions = contributions.filter((c: any) => c.discussion_type === 'position');
      const argumentsFor = contributions.filter((c: any) => c.discussion_type === 'argument_for');
      const argumentsAgainst = contributions.filter((c: any) => c.discussion_type === 'argument_against');

      // Calculate sentiment based on arguments
      const totalArguments = argumentsFor.length + argumentsAgainst.length;
      const sentiment = {
        positive: totalArguments > 0 ? argumentsFor.length / totalArguments : 0,
        negative: totalArguments > 0 ? argumentsAgainst.length / totalArguments : 0,
        neutral: 0,
      };

      // Calculate upvote statistics
      const totalUpvotes = contributions.reduce((sum: number, c: any) => sum + (c.upvotes || 0), 0);
      const avgUpvotesPerContribution = contributions.length > 0 ? totalUpvotes / contributions.length : 0;

      // Get top contributions by upvotes
      const topContributions = contributions
        .filter((c: any) => c.upvotes > 0)
        .sort((a: any, b: any) => (b.upvotes || 0) - (a.upvotes || 0))
        .slice(0, 5)
        .map((c: any) => `${c.text.substring(0, 100)}... (${c.upvotes} upvotes)`);

      return {
        summary: `BCause discussion ${discussionId}: ${contributions.length} contributions from ${participants.length} participants. ${positions.length} positions, ${argumentsFor.length} supporting arguments, ${argumentsAgainst.length} opposing arguments.`,

        sentiment,

        participationStats: {
          totalContributions: contributions.length,
          uniqueParticipants: participants.length,
          positionsCount: positions.length,
          argumentsForCount: argumentsFor.length,
          argumentsAgainstCount: argumentsAgainst.length,
          totalUpvotes,
          averageUpvotesPerContribution: avgUpvotesPerContribution.toFixed(2),
        },

        topContributions,

        breakdown: {
          byType: {
            positions: positions.length,
            argumentsFor: argumentsFor.length,
            argumentsAgainst: argumentsAgainst.length,
          },
        },
      };
    } catch (error) {
      console.error('[BCauseAdapter] Error fetching analysis:', error);
      throw new Error(
        `Failed to fetch analysis for discussion ${discussionId}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async fetchBulk(discussionIds: (string | number)[]): Promise<RawData[]> {
    console.log(`[BCauseAdapter] Fetching bulk data for ${discussionIds.length} discussions`);

    // Fetch all discussions in parallel, but handle individual failures gracefully
    const results = await Promise.allSettled(
      discussionIds.map((id) => this.fetchRaw(id))
    );

    const successfulResults: RawData[] = [];
    const failedIds: (string | number)[] = [];

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successfulResults.push(result.value);
      } else {
        console.error(
          `[BCauseAdapter] Failed to fetch discussion ${discussionIds[index]}:`,
          result.reason
        );
        failedIds.push(discussionIds[index]);
      }
    });

    if (failedIds.length > 0) {
      console.warn(
        `[BCauseAdapter] Failed to fetch ${failedIds.length} out of ${discussionIds.length} discussions:`,
        failedIds
      );
    }

    console.log(
      `[BCauseAdapter] Successfully fetched ${successfulResults.length} out of ${discussionIds.length} discussions`
    );

    return successfulResults;
  }

  /**
   * Fetch BCause AI-generated analysis with widgets
   */
  async fetchWidgetsAnalysis(discussionId: string | number): Promise<{
    reportId: string;
    title: string;
    status: string;
    widgets: string[];
    widgetsData: any;
  }> {
    console.log(`[BCauseAdapter] Fetching widgets analysis for discussion: ${discussionId}`);

    try {
      const url = `${this.backendUrl}/analysis/${discussionId}`;
      const response = await fetch(url);

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(error.message || `Failed to fetch analysis: ${response.statusText}`);
      }

      const data = await response.json();

      // Extract the report ID (first key in the response)
      const reportId = Object.keys(data)[0];
      if (!reportId) {
        throw new Error('No report found in analysis response');
      }

      const reportData = data[reportId];

      return {
        reportId,
        title: reportData.title || `Discussion ${discussionId}`,
        status: reportData.status || 'unknown',
        widgets: Object.keys(reportData.widgets_data || {}),
        widgetsData: reportData.widgets_data || {},
      };
    } catch (error) {
      console.error('[BCauseAdapter] Error fetching widgets analysis:', error);
      throw new Error(
        `Failed to fetch BCause analysis for discussion ${discussionId}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}

// Export singleton instance
export const bcauseAdapter = new BCauseAdapter();
