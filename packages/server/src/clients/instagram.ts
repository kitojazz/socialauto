import { BaseApiClient, type ApiResponse } from './base.js';
import { PlatformRegistry } from '../platforms/registry.js';

// ============================================================================
// Types
// ============================================================================
export interface InstagramAccountInfo {
  id: string;
  name: string;
  username: string;
  biography: string;
  profilePictureUrl: string;
  followersCount: number;
  mediaCount: number;
}

export interface InstagramMediaResponse {
  id: string;
  caption: string;
  mediaType: string;
  mediaUrl: string;
  permalink: string;
  timestamp: string;
  likeCount: number;
  commentsCount: number;
}

export interface InstagramPublishResponse {
  id: string;
  permalink: string;
}

export interface InstagramMediaListItem {
  id: string;
  caption: string;
  mediaType: string;
  mediaUrl: string;
  thumbnailUrl: string;
  permalink: string;
  timestamp: string;
  likes: number;
  comments: number;
}

// ============================================================================
// Instagram API Client
// ============================================================================
export class InstagramClient extends BaseApiClient {
  constructor(accessToken: string) {
    super({
      baseUrl: PlatformRegistry.instagram.apiBaseUrl,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      timeout: 30_000,
    });
  }

  async getChannelInfo(igUserId: string): Promise<ApiResponse<InstagramAccountInfo>> {
    const response = await this.get<{
      id: string;
      name: string;
      username: string;
      biography: string;
      profile_picture_url: string;
      followers_count: number;
      media_count: number;
    }>(`/${igUserId}`, {
      fields: 'id,name,username,biography,profile_picture_url,followers_count,media_count',
    });

    return {
      ...response,
      data: {
        id: response.data.id,
        name: response.data.name,
        username: response.data.username,
        biography: response.data.biography,
        profilePictureUrl: response.data.profile_picture_url,
        followersCount: response.data.followers_count,
        mediaCount: response.data.media_count,
      },
    };
  }

  async uploadVideo(
    caption: string,
    videoFilePath: string,
    userId: string,
  ): Promise<ApiResponse<InstagramPublishResponse>> {
    // Step 1: Create media container
    const containerResponse = await this.post<{ id: string }>(
      `/${userId}/media`,
      {
        media_type: 'REELS',
        video_url: videoFilePath, // In production, this would be a public URL
        caption,
      },
    );

    // Step 2: Publish the container
    const publishResponse = await this.post<{ id: string }>(
      `/${userId}/media_publish`,
      {
        creation_id: containerResponse.data.id,
      },
    );

    return {
      ok: true,
      status: 200,
      data: {
        id: publishResponse.data.id,
        permalink: `https://www.instagram.com/p/${publishResponse.data.id}`,
      },
      headers: {},
    };
  }

  async getPostStats(mediaId: string): Promise<ApiResponse<InstagramMediaResponse>> {
    const response = await this.get<{
      id: string;
      caption: string;
      media_type: string;
      media_url: string;
      permalink: string;
      timestamp: string;
      like_count: number;
      comments_count: number;
    }>(`/${mediaId}`, {
      fields: 'id,caption,media_type,media_url,permalink,timestamp,like_count,comments_count',
    });

    return {
      ...response,
      data: {
        id: response.data.id,
        caption: response.data.caption,
        mediaType: response.data.media_type,
        mediaUrl: response.data.media_url,
        permalink: response.data.permalink,
        timestamp: response.data.timestamp,
        likeCount: response.data.like_count,
        commentsCount: response.data.comments_count,
      },
    };
  }

  async listRecentMedia(userId: string, limit: number = 20): Promise<ApiResponse<InstagramMediaListItem[]>> {
    const response = await this.get<{
      data: Array<{
        id: string;
        caption: string;
        media_type: string;
        media_url: string;
        thumbnail_url?: string;
        permalink: string;
        timestamp: string;
        like_count: number;
        comments_count: number;
      }>;
    }>(`/${userId}/media`, {
      fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count',
      limit,
    });

    const media: InstagramMediaListItem[] = (response.data.data ?? []).map(m => ({
      id: m.id,
      caption: m.caption ?? '',
      mediaType: m.media_type,
      mediaUrl: m.media_url,
      thumbnailUrl: m.thumbnail_url ?? m.media_url,
      permalink: m.permalink,
      timestamp: m.timestamp,
      likes: m.like_count ?? 0,
      comments: m.comments_count ?? 0,
    }));

    return { ...response, data: media };
  }
}
