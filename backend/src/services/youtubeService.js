const axios = require('axios');
const config = require('../config');
const Song = require('../models/Song');

// ── Bounded in-memory cache for search results ──
const MAX_CACHE_SIZE = 500;
const searchCache = new Map();

class YouTubeService {
  constructor() {
    this.apiKey = config.youtube.apiKey;
    this.cacheTTL = config.youtube.searchCacheTTL;
  }

  /**
   * Search YouTube videos
   * @param {string} query - Search query
   * @returns {Promise<Array>} - Array of video results
   */
  async search(query) {
    try {
      // Check cache first
      const cacheKey = query.toLowerCase().trim();
      const cached = searchCache.get(cacheKey);
      
      if (cached) {
        if (Date.now() - cached.timestamp < this.cacheTTL) {
          return cached.data;
        }
        // Expired — remove stale entry
        searchCache.delete(cacheKey);
      }

      // Call YouTube Search API
      const searchResponse = await axios.get(
        'https://www.googleapis.com/youtube/v3/search',
        {
          params: {
            part: 'snippet',
            q: query,
            type: 'video',
            maxResults: 10,
            key: this.apiKey,
          },
        }
      );

      // Log search response for debugging (skip in production)
      if (config.nodeEnv !== 'production') {
        console.log(`YouTube Search Response (first item): ${JSON.stringify(searchResponse.data.items[0]?.snippet, null, 2)}`);
      }

      const videoIds = searchResponse.data.items.map(item => item.id.videoId).join(',');

      // Get video details including duration
      const detailsResponse = await axios.get(
        'https://www.googleapis.com/youtube/v3/videos',
        {
          params: {
            part: 'contentDetails',
            id: videoIds,
            key: this.apiKey,
          },
        }
      );

      // Check which videos are already downloaded
      const existingSongs = await Song.find({
        videoId: { $in: searchResponse.data.items.map(item => item.id.videoId) },
        status: 'ready',
      })
        .select('videoId')
        .lean();

      const downloadedVideoIds = new Set(existingSongs.map(song => song.videoId));

      // Format results
      const results = searchResponse.data.items.map((item, index) => {
        const details = detailsResponse.data.items[index];
        
        return {
          videoId: item.id.videoId,
          title: item.snippet.title,
          thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default.url,
          duration: details ? this.formatDuration(details.contentDetails.duration) : 'N/A',
          channelTitle: item.snippet.channelTitle,
          alreadyDownloaded: downloadedVideoIds.has(item.id.videoId),
        };
      });

      // Cache results (with bounded eviction)
      if (searchCache.size >= MAX_CACHE_SIZE) {
        const firstKey = searchCache.keys().next().value;
        searchCache.delete(firstKey);
      }
      searchCache.set(cacheKey, {
        data: results,
        timestamp: Date.now(),
      });

      return results;
    } catch (error) {
      console.error('YouTube search error:', error.message);
      throw new Error('Failed to search YouTube');
    }
  }

  /**
   * Format ISO 8601 duration to readable format
   * @param {string} duration - ISO 8601 duration (e.g., PT4M13S)
   * @returns {string} - Formatted duration (e.g., 4:13)
   */
  formatDuration(duration) {
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    
    if (!match) return 'N/A';
    
    const hours = parseInt(match[1]) || 0;
    const minutes = parseInt(match[2]) || 0;
    const seconds = parseInt(match[3]) || 0;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;

  }

  /**
   * Get video details by ID
   * @param {string} videoId 
   * @returns {Promise<Object>}
   */
  async getVideoDetails(videoId) {
    try {
      const response = await axios.get(
        'https://www.googleapis.com/youtube/v3/videos',
        {
          params: {
            part: 'snippet,contentDetails',
            id: videoId,
            key: this.apiKey,
          },
        }
      );

      if (config.nodeEnv !== 'production') {
        console.log(`YouTube getVideoDetails response for ID: ${videoId}`);
        console.log(JSON.stringify(response.data, null, 2));
      }

      if (response.data.items.length === 0) {
          throw new Error('Video not found');
      }

      const item = response.data.items[0];
      
      return {
          videoId: item.id,
          title: item.snippet.title,
          thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default?.url || '',
          duration: this.formatDuration(item.contentDetails.duration),
          channelTitle: item.snippet.channelTitle
      };
    } catch (error) {
       console.error("Get Video Details Error:", error.message);
       throw error;
    }
  }
}

module.exports = new YouTubeService();
