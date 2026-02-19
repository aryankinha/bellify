/**
 * ☢️  DELETE EVERYTHING (Nuclear Reset)
 * 
 * Removes:
 *   - All documents from ALL collections (User, TempUser, Song, UserLibrary, Playlist)
 *   - All audio files and subdirectories from storage/audio/
 * 
 * This is a complete factory reset of the application data.
 * 
 * Usage: node scripts/deleteEverything.js
 */

const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');

// Load env from backend root
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const config = require('../src/config');
const User = require('../src/models/User');
const TempUser = require('../src/models/TempUser');
const Song = require('../src/models/Song');
const UserLibrary = require('../src/models/UserLibrary');
const Playlist = require('../src/models/Playlist');

const AUDIO_DIR = path.resolve(__dirname, '..', config.download.storagePath);

async function deleteEverything() {
  console.log('\n☢️  DELETE EVERYTHING SCRIPT');
  console.log('═'.repeat(50));
  console.log(`Database: ${config.mongodb.uri}`);
  console.log(`Audio Dir: ${AUDIO_DIR}`);
  console.log('═'.repeat(50));

  // Safety prompt — requires typing the full phrase
  const readline = require('readline');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  const answer = await new Promise(resolve => {
    rl.question('\n🚨 THIS WILL DELETE ALL DATA: users, songs, playlists, libraries, AND audio files.\nThere is NO undo. Type "DELETE EVERYTHING" to confirm: ', resolve);
  });
  rl.close();

  if (answer !== 'DELETE EVERYTHING') {
    console.log('❌ Aborted. Nothing was deleted.');
    process.exit(0);
  }

  try {
    // Connect to MongoDB
    await mongoose.connect(config.mongodb.uri);
    console.log('\n✅ Connected to MongoDB');

    // 1. Delete all users
    const userResult = await User.deleteMany({});
    console.log(`🗑️  Users:       ${userResult.deletedCount} deleted`);

    // 2. Delete all temp users
    const tempResult = await TempUser.deleteMany({});
    console.log(`🗑️  TempUsers:   ${tempResult.deletedCount} deleted`);

    // 3. Delete all songs
    const songResult = await Song.deleteMany({});
    console.log(`🗑️  Songs:       ${songResult.deletedCount} deleted`);

    // 4. Delete all user libraries
    const libraryResult = await UserLibrary.deleteMany({});
    console.log(`🗑️  Libraries:   ${libraryResult.deletedCount} deleted`);

    // 5. Delete all playlists
    const playlistResult = await Playlist.deleteMany({});
    console.log(`🗑️  Playlists:   ${playlistResult.deletedCount} deleted`);

    // 6. Delete all audio files and subdirectories
    if (fs.existsSync(AUDIO_DIR)) {
      fs.rmSync(AUDIO_DIR, { recursive: true, force: true });
      fs.mkdirSync(AUDIO_DIR, { recursive: true }); // Recreate empty root
      console.log(`🗑️  Audio Files: all deleted from ${AUDIO_DIR}`);
    } else {
      console.log(`📁 Audio directory does not exist: ${AUDIO_DIR}`);
    }

    console.log('\n☢️  COMPLETE RESET DONE. All data has been wiped.\n');
  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

deleteEverything();
