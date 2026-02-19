/**
 * 👤 Delete All Users
 * 
 * Removes:
 *   - All documents from the User collection
 *   - All documents from the TempUser collection
 *   - All documents from the UserLibrary collection (user-specific)
 *   - All documents from the Playlist collection (user-specific)
 * 
 * Songs and audio files are NOT affected (songs are global/shared).
 * 
 * Usage: node scripts/deleteUsers.js
 */

const path = require('path');
const mongoose = require('mongoose');

// Load env from backend root
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const config = require('../src/config');
const User = require('../src/models/User');
const TempUser = require('../src/models/TempUser');
const UserLibrary = require('../src/models/UserLibrary');
const Playlist = require('../src/models/Playlist');

async function deleteUsers() {
  console.log('\n👤 DELETE ALL USERS SCRIPT');
  console.log('─'.repeat(50));
  console.log(`Database: ${config.mongodb.uri}`);
  console.log('─'.repeat(50));

  // Safety prompt
  const readline = require('readline');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  const answer = await new Promise(resolve => {
    rl.question('\n⚠️  This will delete ALL users, temp users, libraries, and playlists.\nSongs and audio files will remain.\nType "DELETE USERS" to confirm: ', resolve);
  });
  rl.close();

  if (answer !== 'DELETE USERS') {
    console.log('❌ Aborted. Nothing was deleted.');
    process.exit(0);
  }

  try {
    // Connect to MongoDB
    await mongoose.connect(config.mongodb.uri);
    console.log('\n✅ Connected to MongoDB');

    // 1. Delete all users
    const userResult = await User.deleteMany({});
    console.log(`🗑️  Deleted ${userResult.deletedCount} users from User collection`);

    // 2. Delete all temp users (pending registrations)
    const tempResult = await TempUser.deleteMany({});
    console.log(`🗑️  Deleted ${tempResult.deletedCount} temp users from TempUser collection`);

    // 3. Delete all user libraries
    const libraryResult = await UserLibrary.deleteMany({});
    console.log(`🗑️  Deleted ${libraryResult.deletedCount} entries from UserLibrary collection`);

    // 4. Delete all playlists
    const playlistResult = await Playlist.deleteMany({});
    console.log(`🗑️  Deleted ${playlistResult.deletedCount} playlists from Playlist collection`);

    console.log('\n✅ All users and user data deleted successfully!');
    console.log('ℹ️  Songs and audio files were preserved.\n');
  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

deleteUsers();
