import type { Resource } from '@/types';

/**
 * Generate mock analysis resources for testing the story editor
 */
export function generateMockAnalyses(projectId: string, userId: string): Omit<Resource, 'id' | 'createdAt' | 'updatedAt'>[] {
  const now = new Date().toISOString();

  return [
    // BCause Summary
    {
      projectId,
      source: 'BCause',
      sourceId: '-OdiLDbtOCwfDnvWsPN-',
      type: 'analysis',
      title: 'Extremism Discussion - Summary',
      description: 'Summary analysis of the discussion on challenging extremism',
      tags: ['bcause', 'analysis', 'summary'],
      metadata: {
        fetchedAt: now,
        analysisType: 'summary',
        discussionId: 'BCause--OdiLDbtOCwfDnvWsPN-',
      },
      raw: {
        analysisType: 'summary',
        data: {
          summary: 'BCause discussion -OdiLDbtOCwfDnvWsPN-: 156 contributions from 42 participants. 23 positions, 67 supporting arguments, 66 opposing arguments.',
          keyPoints: [
            'Immediate action required when encountering extremism',
            'Balance between staying quiet and speaking up',
            'Importance of reporting to platforms',
            'Role of peer discussion in combating extremism',
          ],
        },
      },
      createdBy: userId,
    },

    // BCause Themes
    {
      projectId,
      source: 'BCause',
      sourceId: '-OdiLDbtOCwfDnvWsPN-',
      type: 'analysis',
      title: 'Extremism Discussion - Themes',
      description: 'Key themes identified from the discussion',
      tags: ['bcause', 'analysis', 'themes'],
      metadata: {
        fetchedAt: now,
        analysisType: 'themes',
        discussionId: 'BCause--OdiLDbtOCwfDnvWsPN-',
      },
      raw: {
        analysisType: 'themes',
        data: {
          themes: [
            {
              name: 'Direct Confrontation',
              contributionsCount: 34,
              sentiment: 0.6,
              keywords: ['challenge', 'speak up', 'confront', 'immediate'],
            },
            {
              name: 'Silent Resistance',
              contributionsCount: 28,
              sentiment: 0.4,
              keywords: ['quiet', 'disagree', 'passive', 'safe'],
            },
            {
              name: 'Platform Reporting',
              contributionsCount: 45,
              sentiment: 0.75,
              keywords: ['report', 'platform', 'flag', 'moderation'],
            },
            {
              name: 'Peer Discussion',
              contributionsCount: 49,
              sentiment: 0.7,
              keywords: ['friends', 'discuss', 'educate', 'dialogue'],
            },
          ],
        },
      },
      createdBy: userId,
    },

    // BCause Sentiment
    {
      projectId,
      source: 'BCause',
      sourceId: '-OdiLDbtOCwfDnvWsPN-',
      type: 'analysis',
      title: 'Extremism Discussion - Sentiment Analysis',
      description: 'Sentiment: 72% positive',
      tags: ['bcause', 'analysis', 'sentiment'],
      metadata: {
        fetchedAt: now,
        analysisType: 'sentiment',
        discussionId: 'BCause--OdiLDbtOCwfDnvWsPN-',
        sentiment: {
          positive: 0.72,
          negative: 0.21,
          neutral: 0.07,
        },
      },
      raw: {
        analysisType: 'sentiment',
        data: {
          sentiment: {
            positive: 0.72,
            negative: 0.21,
            neutral: 0.07,
          },
          breakdown: {
            proactive: 0.65,
            cautious: 0.28,
            neutral: 0.07,
          },
        },
      },
      createdBy: userId,
    },

    // BCause Top Contributions
    {
      projectId,
      source: 'BCause',
      sourceId: '-OdiLDbtOCwfDnvWsPN-',
      type: 'analysis',
      title: 'Extremism Discussion - Top Contributions',
      description: '5 top contributions',
      tags: ['bcause', 'analysis', 'top-contributions'],
      metadata: {
        fetchedAt: now,
        analysisType: 'top-contributions',
        discussionId: 'BCause--OdiLDbtOCwfDnvWsPN-',
      },
      raw: {
        analysisType: 'top-contributions',
        data: {
          contributions: [
            {
              id: 'c1',
              text: 'Reporting to platforms is essential but must be combined with personal action to be effective.',
              upvotes: 89,
              type: 'position',
            },
            {
              id: 'c2',
              text: 'Having calm discussions with friends helps prevent radicalization more than confrontation.',
              upvotes: 76,
              type: 'argument_for',
            },
            {
              id: 'c3',
              text: 'Staying silent can be mistaken for agreement and emboldens extremists.',
              upvotes: 68,
              type: 'argument_against',
            },
            {
              id: 'c4',
              text: 'We need both immediate reporting and long-term educational efforts.',
              upvotes: 64,
              type: 'position',
            },
            {
              id: 'c5',
              text: 'Personal safety should be prioritized when deciding how to respond.',
              upvotes: 58,
              type: 'argument_for',
            },
          ],
        },
      },
      createdBy: userId,
    },

    // BCause Participation Stats
    {
      projectId,
      source: 'BCause',
      sourceId: '-OdiLDbtOCwfDnvWsPN-',
      type: 'analysis',
      title: 'Extremism Discussion - Participation Stats',
      description: '156 contributions, 42 participants',
      tags: ['bcause', 'analysis', 'participation-stats'],
      metadata: {
        fetchedAt: now,
        analysisType: 'participation-stats',
        discussionId: 'BCause--OdiLDbtOCwfDnvWsPN-',
        stats: {
          totalContributions: 156,
          uniqueParticipants: 42,
          totalUpvotes: 1247,
          averageUpvotesPerContribution: 8.0,
        },
      },
      raw: {
        analysisType: 'participation-stats',
        data: {
          stats: {
            totalContributions: 156,
            uniqueParticipants: 42,
            positionsCount: 23,
            argumentsForCount: 67,
            argumentsAgainstCount: 66,
            totalUpvotes: 1247,
            averageUpvotesPerContribution: 8.0,
            contributionsByDay: {
              '2024-11-20': 34,
              '2024-11-21': 45,
              '2024-11-22': 38,
              '2024-11-23': 39,
            },
          },
        },
      },
      createdBy: userId,
    },

    // PolisORBIS Opinion Groups
    {
      projectId,
      source: 'PolisORBIS',
      sourceId: '7w2ycbfmdd',
      type: 'analysis',
      title: 'Climate Action Poll - Opinion Groups',
      description: 'Opinion clusters and group analysis',
      tags: ['polisorbis', 'analysis', 'opinion-groups'],
      metadata: {
        fetchedAt: now,
        analysisType: 'opinion-groups',
        discussionId: 'PolisORBIS-7w2ycbfmdd',
      },
      raw: {
        analysisType: 'opinion-groups',
        data: {
          clusters: [
            {
              id: 'g1',
              name: 'Climate Activists',
              size: 145,
              center: [0.8, 0.6],
              description: 'Strongly support immediate climate action',
              agreementLevel: 0.85,
            },
            {
              id: 'g2',
              name: 'Economic Pragmatists',
              size: 98,
              center: [0.2, -0.4],
              description: 'Support gradual transition with economic considerations',
              agreementLevel: 0.72,
            },
            {
              id: 'g3',
              name: 'Technology Optimists',
              size: 87,
              center: [-0.5, 0.3],
              description: 'Believe technology will solve climate issues',
              agreementLevel: 0.68,
            },
          ],
        },
      },
      createdBy: userId,
    },

    // PolisORBIS Consensus Items
    {
      projectId,
      source: 'PolisORBIS',
      sourceId: '7w2ycbfmdd',
      type: 'analysis',
      title: 'Climate Action Poll - Consensus Items',
      description: 'Items with high consensus',
      tags: ['polisorbis', 'analysis', 'consensus-items'],
      metadata: {
        fetchedAt: now,
        analysisType: 'consensus-items',
        discussionId: 'PolisORBIS-7w2ycbfmdd',
      },
      raw: {
        analysisType: 'consensus-items',
        data: {
          consensusItems: [
            {
              id: 't1',
              text: 'Renewable energy should be prioritized in national budgets',
              agreePercent: 89,
              disagreePercent: 5,
              passPercent: 6,
            },
            {
              id: 't2',
              text: 'Plastic waste reduction is urgent and achievable',
              agreePercent: 85,
              disagreePercent: 8,
              passPercent: 7,
            },
            {
              id: 't3',
              text: 'Climate education should be mandatory in schools',
              agreePercent: 82,
              disagreePercent: 11,
              passPercent: 7,
            },
          ],
        },
      },
      createdBy: userId,
    },
  ];
}
