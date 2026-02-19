/**
 * 🎵 Delete All Songs
 * 
 * Removes:
 *   - All documents from the Song collection
 *   - All documents from the UserLibrary collection (since they reference songs)
 *   - All song references from Playlist.songs arrays
 *   - All audio files and subdirectories from storage/audio/
 * 
 * Users, Playlists (structure), and TempUsers are NOT affected.
 * 
 * Usage: node scripts/deleteSongs.js
 */

const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');

// Load env from backend root
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const config = require('../src/config');
const Song = require('../src/models/Song');
const UserLibrary = require('../src/models/UserLibrary');
const Playlist = require('../src/models/Playlist');

const AUDIO_DIR = path.resolve(__dirname, '..', config.download.storagePath);

async function deleteSongs() {
  console.log('\n🎵 DELETE ALL SONGS SCRIPT');
  console.log('─'.repeat(50));
  console.log(`Database: ${config.mongodb.uri}`);
  console.log(`Audio Dir: ${AUDIO_DIR}`);
  console.log('─'.repeat(50));

  // Safety prompt
  const readline = require('readline');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  const answer = await new Promise(resolve => {
    rl.question('\n⚠️  This will delete ALL songs, library entries, and audio files.\nType "DELETE SONGS" to confirm: ', resolve);
  });
  rl.close();

  if (answer !== 'DELETE SONGS') {
    console.log('❌ Aborted. Nothing was deleted.');
    process.exit(0);
  }

  try {
    // Connect to MongoDB
    await mongoose.connect(config.mongodb.uri);
    console.log('\n✅ Connected to MongoDB');

    // 1. Delete all songs from DB
    const songResult = await Song.deleteMany({});
    console.log(`🗑️  Deleted ${songResult.deletedCount} songs from Song collection`);

    // 2. Delete all user library entries (they reference songs by videoId)
    const libraryResult = await UserLibrary.deleteMany({});
    console.log(`🗑️  Deleted ${libraryResult.deletedCount} entries from UserLibrary collection`);

    // 3. Clear all song references from playlists (keep playlists, just empty their songs array)
    const playlistResult = await Playlist.updateMany({}, { $set: { songs: [] } });
    console.log(`🗑️  Cleared songs from ${playlistResult.modifiedCount} playlists`);

    // 4. Delete audio files and subdirectories
    if (fs.existsSync(AUDIO_DIR)) {
      fs.rmSync(AUDIO_DIR, { recursive: true, force: true });
      fs.mkdirSync(AUDIO_DIR, { recursive: true }); // Recreate empty root
      console.log(`🗑️  Deleted all files from ${AUDIO_DIR}`);
    } else {
      console.log(`📁 Audio directory does not exist: ${AUDIO_DIR}`);
    }

    console.log('\n✅ All songs deleted successfully!\n');
  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

deleteSongs();
