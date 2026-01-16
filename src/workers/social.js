/**
 * TESLA RADIX - Social Cortex (Worker Thread)
 * COMPLETE EDITION - RESTORED ALL FUNCTIONS
 * Handles Instagram Automation: Login, Feed, Story, Profile Update
 * Powered by: instagram-private-api
 */

import { parentPort, workerData } from 'node:worker_threads';
import { IgApiClient } from 'instagram-private-api';
import fs from 'fs';
import path from 'path';

class SocialWorker {
  constructor() {
    this.ig = new IgApiClient();
    this.sessionFile = path.join(process.cwd(), 'session', 'ig_session.json');
    this.isLoggedIn = false;
    this.username = null;
  }

  /**
   * Main Task Dispatcher
   */
  async handleTask(msg) {
    const { taskId, action, data } = msg;

    try {
      let result;

      // Auto-Login Check (Lazy Login)
      // Jika belum login, dan data login tersedia di payload, lakukan login dulu
      if (!this.isLoggedIn && action !== 'login') {
        if (data.username && data.password) {
          await this.login(data.username, data.password);
        } else {
          // Jika username tersimpan di memori worker (setelah login pertama)
          // kita asumsikan sesi masih valid
          if (!this.username) {
             throw new Error("Worker not logged in & no credentials provided.");
          }
        }
      }

      switch (action) {
        case 'login':
          result = await this.login(data.username, data.password);
          break;
          
        case 'publish': // Default to Feed
        case 'post_feed':
          result = await this.publishFeed(data);
          break;
          
        case 'post_story':
          result = await this.publishStory(data);
          break;
          
        case 'update_profile':
          result = await this.updateProfile(data);
          break;
          
        case 'get_profile':
          result = await this.getProfileInfo(data.targetUsername);
          break;
          
        default:
          throw new Error(`Unknown social command: ${action}`);
      }

      // Send Success Response
      if (parentPort) {
        parentPort.postMessage({ type: 'result', taskId, data: result });
      }

    } catch (error) {
      // Send Error Response
      console.error(`[SOCIAL] Error in action '${action}':`, error);
      if (parentPort) {
        parentPort.postMessage({ type: 'result', taskId, error: error.message });
      }
    }
  }

  /**
   * 1. ROBUST LOGIN SYSTEM (With Session Caching & Simulation)
   */
  async login(username, password) {
    if (!username || !password) throw new Error("Credentials missing.");

    this.username = username;
    this.ig.state.generateDevice(username);

    // A. Coba Load Session dari Disk
    if (fs.existsSync(this.sessionFile)) {
      try {
        console.log('[SOCIAL] Loading saved session...');
        const savedSession = JSON.parse(fs.readFileSync(this.sessionFile, 'utf8'));
        await this.ig.state.deserialize(savedSession);
        
        // Validasi session dengan request ringan
        await this.ig.account.currentUser();
        
        this.isLoggedIn = true;
        console.log('[SOCIAL] Session restored successfully.');
        return { success: true, method: 'restored' };
      } catch (e) {
        console.log('[SOCIAL] Saved session expired/invalid. Refreshing...');
      }
    }

    // B. Fresh Login Flow
    try {
      console.log(`[SOCIAL] Initiating fresh login for @${username}...`);
      
      // Simulasi prilaku manusia (Pre-Login) agar tidak terdeteksi bot
      await this.ig.simulate.preLoginFlow();
      
      const loggedInUser = await this.ig.account.login(username, password);
      
      // Simulasi prilaku manusia (Post-Login)
      process.nextTick(async () => await this.ig.simulate.postLoginFlow());

      // Simpan Session
      await this.saveSession();
      
      this.isLoggedIn = true;
      console.log(`[SOCIAL] Login Success! User ID: ${loggedInUser.pk}`);
      
      return { 
        success: true, 
        method: 'fresh',
        userId: loggedInUser.pk, 
        username: loggedInUser.username 
      };

    } catch (error) {
      this.isLoggedIn = false;
      if (error.response && error.response.body && error.response.body.message === 'challenge_required') {
        throw new Error("IG CHALLENGE REQUIRED: Account blocked by Instagram Checkpoint. Please login via browser to verify.");
      }
      throw error;
    }
  }

  /**
   * Helper: Save Session to Disk
   */
  async saveSession() {
    const serialized = await this.ig.state.serialize();
    delete serialized.constants; // Hapus konstanta statis
    fs.writeFileSync(this.sessionFile, JSON.stringify(serialized));
  }

  /**
   * 2. PUBLISH TO FEED
   */
  async publishFeed(data) {
    this.ensureLogin();
    const { file, caption } = data;
    const imageBuffer = this.toBuffer(file);

    console.log('[SOCIAL] Uploading photo to Feed...');
    
    const publishResult = await this.ig.publish.photo({
      file: imageBuffer,
      caption: caption || '',
    });

    if (publishResult.status === 'ok') {
      const code = publishResult.media.code;
      const url = `https://www.instagram.com/p/${code}/`;
      return { success: true, mediaId: publishResult.media.id, code, url };
    }
    throw new Error("Upload failed (Status not OK)");
  }

  /**
   * 3. PUBLISH TO STORY (RESTORED FUNCTION)
   */
  async publishStory(data) {
    this.ensureLogin();
    const { file, caption } = data; // caption di story biasanya sticker, tapi disini basic dulu
    const imageBuffer = this.toBuffer(file);

    console.log('[SOCIAL] Uploading photo to Story...');

    const publishResult = await this.ig.publish.story({
      file: imageBuffer,
      // Sticker konfigurasi bisa ditambahkan disini jika ingin lebih kompleks
    });

    if (publishResult.status === 'ok') {
      return { success: true, mediaId: publishResult.media.id, type: 'story' };
    }
    throw new Error("Story upload failed");
  }

  /**
   * 4. UPDATE PROFILE (RESTORED FUNCTION)
   * Berguna untuk sinkronisasi bio/foto profil bot
   */
  async updateProfile(data) {
    this.ensureLogin();
    const { biography, profilePic } = data;
    
    // Update Bio (jika ada)
    if (biography) {
      console.log('[SOCIAL] Updating Biography...');
      await this.ig.account.setBiography(biography);
    }

    // Update Profile Picture (jika ada)
    if (profilePic) {
      console.log('[SOCIAL] Updating Profile Picture...');
      const imageBuffer = this.toBuffer(profilePic);
      await this.ig.account.changeProfilePicture(imageBuffer);
    }

    return { success: true, updated: { biography: !!biography, profilePic: !!profilePic } };
  }

  /**
   * 5. GET PROFILE INFO (RESTORED FUNCTION)
   */
  async getProfileInfo(targetUsername) {
    this.ensureLogin();
    // Jika tidak ada target, ambil info diri sendiri
    if (!targetUsername) {
      const currentUser = await this.ig.account.currentUser();
      return currentUser;
    }
    
    // Ambil info user lain
    const id = await this.ig.user.getIdByUsername(targetUsername);
    const info = await this.ig.user.info(id);
    return info;
  }

  /**
   * Utils
   */
  ensureLogin() {
    if (!this.isLoggedIn) throw new Error("Worker not logged in. Call 'login' first.");
  }

  toBuffer(data) {
    if (Buffer.isBuffer(data)) return data;
    if (data && data.type === 'Buffer') return Buffer.from(data.data);
    if (typeof data === 'string') return Buffer.from(data, 'base64'); // Asumsi base64 string
    // Handle Uint8Array from main thread transfer
    return Buffer.from(data); 
  }
}

// ========================================================================
// START WORKER
// ========================================================================

const worker = new SocialWorker();

// Ensure session directory
if (!fs.existsSync(path.join(process.cwd(), 'session'))) {
    fs.mkdirSync(path.join(process.cwd(), 'session'), { recursive: true });
}

if (parentPort) {
  parentPort.on('message', (msg) => {
    worker.handleTask(msg);
  });
  
  // Signal ready
  parentPort.postMessage({ type: 'ready' });
}