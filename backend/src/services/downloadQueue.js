const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;
const Song = require('../models/Song');
const UserLibrary = require('../models/UserLibrary');
const config = require('../config');

const MAX_QUEUE_SIZE = 100;

class DownloadQueue {
  constructor() {
    this.queue = [];
    this.activeDownloads = 0;
    this.maxConcurrent = config.download.maxConcurrent;
    this.storagePath = config.download.storagePath;
  }

  /**
   * Add a download job to the queue
   * @param {Object} songData - Song metadata
   */
  async addToQueue(songData) {
    const { videoId, title, thumbnail, duration, channelTitle } = songData;

    // Check if song already exists
    let song = await Song.findOne({ videoId });

    if (!song) {
      // Reject if queue is full
      if (this.queue.length >= MAX_QUEUE_SIZE) {
        throw new Error('Server busy. Try again later.');
      }

      // Create new song record
      song = await Song.create({
        videoId,
        title,
        thumbnail,
        duration,
        channelTitle,
        status: 'processing',
      });

      // Add to queue
      this.queue.push({
        videoId,
        songId: song._id,
      });

      // Process queue
      this.processQueue();
    }

    return song;
  }

  /**
   * Process the download queue
   */
  async processQueue() {
    // Check if we can start a new download
    if (this.activeDownloads >= this.maxConcurrent || this.queue.length === 0) {
      return;
    }

    // Get next job
    const job = this.queue.shift();
    this.activeDownloads++;

    try {
      await this.downloadAudio(job.videoId, job.songId);
    } catch (error) {
      console.error(`Download failed for ${job.videoId}:`, error.message);
    } finally {
      this.activeDownloads--;
      // Process next job in queue
      this.processQueue();
    }
  }

  /**
   * Clean up a failed download: remove Song doc and any UserLibrary refs.
   */
  async _cleanupFailed(videoId, songId) {
    try {
      await Song.findByIdAndDelete(songId);
      await UserLibrary.deleteMany({ videoId });
      console.log(`Cleaned up failed song: ${videoId}`);
    } catch (err) {
      console.error(`Cleanup DB error for ${videoId}:`, err.message);
    }
  }

  /**
   * Download audio using yt-dlp
   * @param {string} videoId - YouTube video ID
   * @param {string} songId - MongoDB song ID
   */
  async downloadAudio(videoId, songId) {
    return new Promise(async (resolve, reject) => {
      try {
        // Get first letter for subdirectory
        const firstLetter = videoId[0].toLowerCase();
        const dirPath = path.join(this.storagePath, firstLetter);
        const outputPath = path.join(dirPath, `${videoId}.m4a`);

        // Ensure directory exists
        await fs.mkdir(dirPath, { recursive: true });

        // Spawn yt-dlp process
        const ytdlp = spawn('yt-dlp', [
          '-f', 'bestaudio[ext=m4a]/bestaudio',
          '--extract-audio',
          '--audio-format', 'm4a',
          '--audio-quality', '128K',
          '-o', outputPath,
          `https://www.youtube.com/watch?v=${videoId}`,
        ]);

        let errorOutput = '';
        let settled = false; // Prevent double resolve/reject

        // Safety timeout: kill process if it exceeds 5 minutes
        const downloadTimeout = setTimeout(async () => {
          if (!settled) {
            settled = true;
            try { ytdlp.kill('SIGKILL'); } catch (_) {}
            await fs.unlink(outputPath).catch(() => {});
            await this._cleanupFailed(videoId, songId);
            reject(new Error('Download timed out'));
          }
        }, 5 * 60 * 1000); // 5 minutes

        // Handle stderr (yt-dlp outputs progress to stderr)
        ytdlp.stderr.on('data', (data) => {
          errorOutput += data.toString();
        });

        // Handle process exit
        ytdlp.on('close', async (code) => {
          clearTimeout(downloadTimeout);
          if (settled) return;
          settled = true;

          if (code === 0) {
            // Download successful — update song to ready
            try {
              await Song.findByIdAndUpdate(songId, {
                status: 'ready',
                filePath: `${firstLetter}/${videoId}.m4a`,
                updatedAt: Date.now(),
              });
              
              console.log(`Download complete: ${videoId}`);
              resolve();
            } catch (err) {
              console.error(`DB update failed for ${videoId}:`, err.message);
              reject(err);
            }
          } else {
            // Download failed — remove song + library entries entirely
            console.error(`yt-dlp error for ${videoId}:`, errorOutput);
            await fs.unlink(outputPath).catch(() => {});
            await this._cleanupFailed(videoId, songId);
            reject(new Error('Download failed'));
          }
        });

        // Handle process error
        ytdlp.on('error', async (err) => {
          clearTimeout(downloadTimeout);
          if (settled) return;
          settled = true;

          console.error(`Process error for ${videoId}:`, err.message);
          await fs.unlink(outputPath).catch(() => {});
          await this._cleanupFailed(videoId, songId);
          reject(err);
        });
      } catch (error) {
        console.error(`Setup error for ${videoId}:`, error.message);
        reject(error);
      }
    });
  }

  /**
   * Get queue status
   * @returns {Object} - Queue status
   */
  getStatus() {
    return {
      queued: this.queue.length,
      active: this.activeDownloads,
      maxConcurrent: this.maxConcurrent,
    };
  }
}

module.exports = new DownloadQueue();
