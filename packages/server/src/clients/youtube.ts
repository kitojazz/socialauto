import { BaseApiClient, type ApiResponse } from './base.js';
import { PlatformRegistry } from '../platforms/registry.js';

// ============================================================================
// Types
// ============================================================================
export interface YouTubeChannelInfo {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  subscriberCount: number;
  videoCount: number;
  viewCount: number;
}

export interface YouTubeVideoResponse {
  id: string;
  snippet: {
    title: string;
    description: string;
    publishedAt: string;
    thumbnails: Record<string, { url: string; width: number; height: number }>;
  };
  statistics: {
    viewCount: string;
    likeCount: string;
    commentCount: string;
  };
}

export interface YouTubeVideoListItem {
  id: string;
  title: string;
  thumbnail: string;
  publishedAt: string;
  views: number;
  likes: number;
  comments: number;
  duration: string;
}

export interface YouTubeUploadResponse {
  id: string;
  snippet: {
    title: string;
    publishedAt: string;
  };
}

// ============================================================================
// YouTube API Client
// ============================================================================
export class YouTubeClient extends BaseApiClient {
  constructor(accessToken: string) {
    super({
      baseUrl: PlatformRegistry.youtube.apiBaseUrl,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      timeout: 30_000,
    });
  }

  async getChannelInfo(): Promise<ApiResponse<YouTubeChannelInfo>> {
    const response = await this.get<{
      items: Array<{
        id: string;
        snippet: {
          title: string;
          description: string;
          thumbnails: Record<string, { url: string }>;
        };
        statistics: {
          subscriberCount: string;
          videoCount: string;
          viewCount: string;
        };
      }>;
    }>('/channels', {
      part: 'snippet,statistics',
      mine: 'true',
    });

    const channel = response.data.items[0];
    if (!channel) {
      throw new Error('No YouTube channel found');
    }

    return {
      ...response,
      data: {
        id: channel.id,
        title: channel.snippet.title,
        description: channel.snippet.description,
        thumbnailUrl: channel.snippet.thumbnails.default?.url ?? '',
        subscriberCount: Number(channel.statistics.subscriberCount),
        videoCount: Number(channel.statistics.videoCount),
        viewCount: Number(channel.statistics.viewCount),
      },
    };
  }

  async uploadVideo(
    title: string,
    description: string,
    _videoFilePath: string,
    privacyStatus: 'public' | 'unlisted' | 'private' = 'private',
  ): Promise<ApiResponse<YouTubeUploadResponse>> {
    // Step 1: Initialize resumable upload
    const initResponse = await this.post<{ id: string; uploadUrl: string }>(
      '/upload/videos',
      {
        snippet: {
          title,
          description,
        },
        status: {
          privacyStatus,
          selfDeclaredMadeForKids: false,
        },
      },
      {
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': 'video/mp4',
      },
    );

    // Step 2: Upload the video file
    // In production, this would stream the file to the uploadUrl
    // For now, return the upload ID
    return {
      ok: true,
      status: 200,
      data: {
        id: initResponse.data.id,
        snippet: {
          title,
          publishedAt: new Date().toISOString(),
        },
      },
      headers: {},
    };
  }

  async getPostStats(videoId: string): Promise<ApiResponse<YouTubeVideoResponse>> {
    const response = await this.get<{ items: YouTubeVideoResponse[] }>(
      '/videos',
      {
        part: 'snippet,statistics',
        id: videoId,
      },
    );

    const video = response.data.items[0];
    if (!video) {
      throw new Error(`Video ${videoId} not found`);
    }

    return {
      ...response,
      data: video,
    };
  }

  async listRecentVideos(maxResults: number = 10): Promise<ApiResponse<YouTubeVideoListItem[]>> {
    const searchResponse = await this.get<{
      items: Array<{ id: { videoId: string } }>;
    }>('/search', {
      part: 'snippet',
      forMine: 'true',
      type: 'video',
      order: 'date',
      maxResults,
    });

    const videoIds = searchResponse.data.items.map(item => item.id.videoId).join(',');
    if (!videoIds) {
      return { ...searchResponse, data: [] };
    }

    const videosResponse = await this.get<{
      items: Array<{
        id: string;
        snippet: {
          title: string;
          publishedAt: string;
          thumbnails: Record<string, { url: string }>;
        };
        statistics: {
          viewCount: string;
          likeCount: string;
          commentCount: string;
        };
        contentDetails: {
          duration: string;
        };
      }>;
    }>('/videos', {
      part: 'snippet,statistics,contentDetails',
      id: videoIds,
    });

    const videos: YouTubeVideoListItem[] = videosResponse.data.items.map(v => ({
      id: v.id,
      title: v.snippet.title,
      thumbnail: v.snippet.thumbnails.medium?.url ?? v.snippet.thumbnails.default?.url ?? '',
      publishedAt: v.snippet.publishedAt,
      views: Number(v.statistics.viewCount ?? 0),
      likes: Number(v.statistics.likeCount ?? 0),
      comments: Number(v.statistics.commentCount ?? 0),
      duration: v.contentDetails.duration,
    }));

    return { ...videosResponse, data: videos };
  }
}
