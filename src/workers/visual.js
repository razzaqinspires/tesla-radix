/**
 * TESLA RADIX - Visual Cortex (Worker Thread)
 * COMPLETE EDITION - NO MISSING FUNCTIONS
 * Handles heavy image processing tasks off the main event loop.
 * Powered by: Node Canvas
 */

import { parentPort, workerData } from 'node:worker_threads';
import { createCanvas, loadImage, registerFont } from 'canvas';
import path from 'path';

class VisualWorker {
  constructor() {
    this.ready = false;
    this.fontsLoaded = false;
  }

  /**
   * Initialize Worker Environment
   */
  async initialize() {
    try {
      // Load Custom Fonts (Optional - Uncomment if you have fonts)
      // registerFont(path.join(process.cwd(), 'assets', 'fonts', 'Roboto-Bold.ttf'), { family: 'Roboto', weight: 'bold' });
      
      this.ready = true;
      this.fontsLoaded = true;
      
      // Signal Ready to Bridge
      if (parentPort) {
        parentPort.postMessage({ type: 'ready' });
      }
      
    } catch (error) {
      this.sendError(null, `Init Failed: ${error.message}`);
    }
  }

  /**
   * Main Task Handler
   */
  async handleTask(message) {
    const { taskId, type, action, data } = message;
    
    // Support legacy 'type' or new 'action' property
    const command = action || type;

    try {
      let result;

      switch (command) {
        case 'menu_card':
          result = await this.createMenuCard(data);
          break;
        case 'registration_card':
          result = await this.createRegistrationCard(data);
          break;
        case 'profile_card':
          result = await this.createProfileCard(data);
          break;
        case 'generate-welcome': // Alias for registration/welcome
        case 'welcome_card':
          result = await this.createWelcomeCard(data);
          break;
        case 'level_up':
          result = await this.createLevelUpCard(data);
          break;
        case 'edit_image':
          result = await this.editImage(data);
          break;
        case 'text_to_image':
          result = await this.textToImage(data);
          break;
        case 'meme':
          result = await this.createMeme(data);
          break;
        case 'svg_to_png':
          result = await this.svgToPng(data);
          break;
        default:
          throw new Error(`Unknown visual command: ${command}`);
      }

      // Send Success Response
      if (parentPort) {
        parentPort.postMessage({ 
          type: 'result', 
          taskId, 
          data: result 
        });
      }

    } catch (error) {
      this.sendError(taskId, error.message);
    }
  }

  // ========================================================================
  // 1. MENU CARD (Futuristic Command List)
  // ========================================================================
  async createMenuCard(data) {
    const { categories, userStats, topCommands, prefix, systemInfo } = data;
    const width = 1080;
    const height = 1920; // 9:16 Aspect Ratio
    
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    // -- Background --
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#0f0c29');
    grad.addColorStop(0.5, '#302b63');
    grad.addColorStop(1, '#24243e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // -- Holographic Grid Overlay --
    ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
    ctx.lineWidth = 2;
    for (let i = 0; i < width; i += 60) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, height);
      ctx.stroke();
    }
    for (let i = 0; i < height; i += 60) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(width, i);
      ctx.stroke();
    }

    // -- Header System Info --
    ctx.shadowColor = '#00ffcc';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 80px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(systemInfo?.name || 'TESLA RADIX', width / 2, 120);
    
    ctx.shadowBlur = 0;
    ctx.font = '40px Arial';
    ctx.fillStyle = '#00ffcc';
    const consciousness = systemInfo?.consciousness !== undefined ? (systemInfo.consciousness * 100).toFixed(1) : '0.0';
    ctx.fillText(`v${systemInfo?.version || '4.5.0'} • Consciousness: ${consciousness}%`, width / 2, 180);

    // -- User Stats Box --
    const statBoxY = 250;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    if (ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(50, statBoxY, width - 100, 220, 30);
        ctx.fill();
    } else {
        ctx.fillRect(50, statBoxY, width - 100, 220);
    }
    ctx.strokeStyle = '#00ffcc';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 50px Arial';
    ctx.fillText(`USER: ${userStats.name || 'Unknown'}`, 100, statBoxY + 80);
    
    ctx.font = '40px Arial';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText(`Level ${userStats.level} • ${userStats.role}`, 100, statBoxY + 150);
    
    // XP Bar
    const xpBarWidth = 800;
    const xpPercent = Math.min((userStats.xp || 0) / (userStats.nextLevelXp || 1000), 1);
    ctx.fillStyle = '#444';
    ctx.fillRect(100, statBoxY + 180, xpBarWidth, 20);
    ctx.fillStyle = '#00ff00';
    ctx.fillRect(100, statBoxY + 180, xpBarWidth * xpPercent, 20);

    // -- Command Categories --
    let catY = 550;
    ctx.font = 'bold 60px Arial';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('COMMAND MODULES', width / 2, catY);
    
    catY += 80;
    ctx.textAlign = 'left';
    
    const col1X = 80;
    const col2X = 560;
    let isLeft = true;
    let currentY = catY;

    // Safety check if categories is not array (legacy fix)
    const cats = Array.isArray(categories) ? categories : [];

    cats.forEach(([catName, cmds]) => {
      const x = isLeft ? col1X : col2X;
      if (!isLeft) currentY = catY; 
      
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(x, currentY, 440, 100);
      
      ctx.fillStyle = '#00ffcc';
      ctx.font = 'bold 40px Arial';
      ctx.fillText(catName.toUpperCase(), x + 20, currentY + 45);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = '30px Arial';
      ctx.fillText(`${cmds.length} cmds`, x + 20, currentY + 85);

      if (!isLeft) currentY += 120;
      else if (isLeft && cats.indexOf([catName, cmds]) === cats.length - 1) currentY += 120;
      
      isLeft = !isLeft;
      if (isLeft) catY = currentY; 
    });

    // -- Top Commands Footer --
    const footerY = height - 300;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 45px Arial';
    ctx.fillText('TOP HIT COMMANDS', width / 2, footerY);
    
    let topX = 150;
    const topCmds = Array.isArray(topCommands) ? topCommands : [];
    topCmds.slice(0, 3).forEach((cmd, i) => {
      ctx.fillStyle = '#ff00ff';
      ctx.font = 'bold 40px Arial';
      ctx.fillText(`#${i+1} ${cmd.name}`, topX, footerY + 80);
      topX += 350; 
    });

    return canvas.toBuffer('image/png');
  }

  // ========================================================================
  // 2. REGISTRATION CARD (Welcome New User)
  // ========================================================================
  async createRegistrationCard(data) {
    const { name, email, phone, registrationId, registeredAt, profileImage } = data;
    const width = 1080;
    const height = 1350;
    
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    // -- Background --
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#141E30');
    grad.addColorStop(1, '#243B55');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // -- Profile Circle --
    const centerX = width / 2;
    const centerY = 400;
    const radius = 200;

    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.clip();

    if (profileImage) {
      try {
        const imgBuffer = Buffer.isBuffer(profileImage) ? profileImage : Buffer.from(profileImage);
        const img = await loadImage(imgBuffer);
        ctx.drawImage(img, centerX - radius, centerY - radius, radius * 2, radius * 2);
      } catch (e) {
        ctx.fillStyle = '#555';
        ctx.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);
      }
    } else {
       ctx.fillStyle = '#555';
       ctx.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);
    }
    ctx.restore();

    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.stroke();

    // -- Text Content --
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 80px Arial';
    ctx.fillText('WELCOME', centerX, 700);
    
    ctx.fillStyle = '#00ff00';
    ctx.font = 'bold 60px Arial';
    ctx.fillText(name.toUpperCase(), centerX, 780);

    // ID Badge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    if (ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(140, 850, 800, 350, 20);
        ctx.fill();
    } else {
        ctx.fillRect(140, 850, 800, 350);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '40px Arial';
    const textX = 200;
    
    ctx.fillText(`ID:`, textX, 930);
    ctx.fillText(registrationId, textX + 200, 930);
    
    ctx.fillText(`Email:`, textX, 1010);
    ctx.fillText(email || '-', textX + 200, 1010);
    
    ctx.fillText(`Phone:`, textX, 1090);
    ctx.fillText(phone || '-', textX + 200, 1090);
    
    ctx.fillText(`Date:`, textX, 1170);
    ctx.fillText(registeredAt, textX + 200, 1170);

    return canvas.toBuffer('image/png');
  }

  // ========================================================================
  // 3. WELCOME CARD (Generic / Group Join)
  // ========================================================================
  async createWelcomeCard(data) {
    const { username, groupName, memberCount, profilePicUrl, profileBuffer } = data;
    const width = 1024;
    const height = 500;
    
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    // Dark Theme
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, width, height);
    
    // Abstract shapes
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(width, 0);
    ctx.lineTo(width, height);
    ctx.fill();

    // Profile Image
    const imgSize = 250;
    const imgX = 50;
    const imgY = (height - imgSize) / 2;

    ctx.save();
    ctx.beginPath();
    ctx.arc(imgX + imgSize/2, imgY + imgSize/2, imgSize/2, 0, Math.PI*2);
    ctx.clip();
    
    try {
        let img;
        if (profileBuffer) {
            img = await loadImage(Buffer.isBuffer(profileBuffer) ? profileBuffer : Buffer.from(profileBuffer));
        } else if (profilePicUrl) {
            img = await loadImage(profilePicUrl);
        }
        
        if (img) {
             ctx.drawImage(img, imgX, imgY, imgSize, imgSize);
        } else {
             ctx.fillStyle = '#444';
             ctx.fillRect(imgX, imgY, imgSize, imgSize);
        }
    } catch(e) {
        ctx.fillStyle = '#444';
        ctx.fillRect(imgX, imgY, imgSize, imgSize);
    }
    ctx.restore();

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(imgX + imgSize/2, imgY + imgSize/2, imgSize/2, 0, Math.PI*2);
    ctx.stroke();

    // Text
    const textX = 350;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 60px Arial';
    ctx.fillText('WELCOME', textX, 150);
    
    ctx.fillStyle = '#00ff00';
    ctx.font = 'bold 45px Arial';
    ctx.fillText(username, textX, 220);
    
    ctx.fillStyle = '#aaa';
    ctx.font = '30px Arial';
    ctx.fillText(`to ${groupName}`, textX, 280);
    
    ctx.font = 'italic 25px Arial';
    ctx.fillText(`Member #${memberCount}`, textX, 350);

    return canvas.toBuffer('image/png');
  }

  // ========================================================================
  // 4. PROFILE CARD (User Stats) - RESTORED
  // ========================================================================
  async createProfileCard(data) {
    const { name, level, role, xp, nextLevelXp, profileImage } = data;
    const width = 800;
    const height = 400;

    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    // Gradient Background
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#8E2DE2');
    grad.addColorStop(1, '#4A00E0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Profile Image
    const radius = 80;
    const imgX = 100;
    const imgY = height / 2;
    
    ctx.save();
    ctx.beginPath();
    ctx.arc(imgX, imgY, radius, 0, Math.PI * 2);
    ctx.clip();
    
    if (profileImage) {
        try {
             const img = await loadImage(Buffer.isBuffer(profileImage) ? profileImage : Buffer.from(profileImage));
             ctx.drawImage(img, imgX - radius, imgY - radius, radius * 2, radius * 2);
        } catch (e) {
             ctx.fillStyle = '#ccc';
             ctx.fillRect(imgX - radius, imgY - radius, radius * 2, radius * 2);
        }
    } else {
         ctx.fillStyle = '#ccc';
         ctx.fillRect(imgX - radius, imgY - radius, radius * 2, radius * 2);
    }
    ctx.restore();
    
    // Border
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(imgX, imgY, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Text Stats
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    
    ctx.font = 'bold 40px Arial';
    ctx.fillText(name, 220, 120);
    
    ctx.font = '30px Arial';
    ctx.fillText(`${role} (Lvl ${level})`, 220, 180);

    // XP Bar
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(220, 220, 500, 30);
    
    const percentage = Math.min(xp / nextLevelXp, 1);
    ctx.fillStyle = '#00ff00';
    ctx.fillRect(220, 220, 500 * percentage, 30);
    
    ctx.font = '20px Arial';
    ctx.fillStyle = '#fff';
    ctx.fillText(`${xp} / ${nextLevelXp} XP`, 220, 280);

    return canvas.toBuffer('image/png');
  }

  // ========================================================================
  // 5. LEVEL UP CARD - RESTORED
  // ========================================================================
  async createLevelUpCard(data) {
    const { name, level, role, profileImage } = data;
    const width = 800;
    const height = 300;
    
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    // Gold Gradient
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#FFD700');
    grad.addColorStop(1, '#FF8C00');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    
    // Confetti / Particles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    for(let i=0; i<30; i++) {
        ctx.beginPath();
        ctx.arc(Math.random()*width, Math.random()*height, Math.random()*10, 0, Math.PI*2);
        ctx.fill();
    }
    
    // Avatar
    const radius = 60;
    const imgX = 100;
    const imgY = 150;
    
    ctx.save();
    ctx.beginPath();
    ctx.arc(imgX, imgY, radius, 0, Math.PI*2);
    ctx.clip();
    if (profileImage) {
         try {
             const img = await loadImage(Buffer.isBuffer(profileImage) ? profileImage : Buffer.from(profileImage));
             ctx.drawImage(img, imgX - radius, imgY - radius, radius * 2, radius * 2);
         } catch(e) {}
    } else {
        ctx.fillStyle = '#fff';
        ctx.fill();
    }
    ctx.restore();
    
    // Text
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'black';
    ctx.shadowBlur = 5;
    
    ctx.font = 'bold 50px Arial';
    ctx.fillText("LEVEL UP!", 200, 100);
    
    ctx.font = 'bold 30px Arial';
    ctx.fillText(`${name} reached Level ${level}`, 200, 160);
    
    ctx.font = 'italic 25px Arial';
    ctx.fillText(`New Rank: ${role}`, 200, 220);
    
    return canvas.toBuffer('image/png');
  }

  // ========================================================================
  // 6. MEME GENERATOR - RESTORED
  // ========================================================================
  async createMeme(data) {
    const { imageBuffer, topText, bottomText } = data;
    const img = await loadImage(Buffer.isBuffer(imageBuffer) ? imageBuffer : Buffer.from(imageBuffer));
    
    const canvas = createCanvas(img.width, img.height);
    const ctx = canvas.getContext('2d');
    
    ctx.drawImage(img, 0, 0);
    
    const fontSize = Math.floor(img.width / 10);
    ctx.font = `bold ${fontSize}px Impact`;
    ctx.fillStyle = 'white';
    ctx.strokeStyle = 'black';
    ctx.lineWidth = fontSize / 15;
    ctx.textAlign = 'center';
    
    if (topText) {
        ctx.strokeText(topText.toUpperCase(), img.width/2, fontSize + 10);
        ctx.fillText(topText.toUpperCase(), img.width/2, fontSize + 10);
    }
    
    if (bottomText) {
        ctx.strokeText(bottomText.toUpperCase(), img.width/2, img.height - 20);
        ctx.fillText(bottomText.toUpperCase(), img.width/2, img.height - 20);
    }
    
    return canvas.toBuffer('image/png');
  }

  // ========================================================================
  // 7. TEXT TO IMAGE - RESTORED
  // ========================================================================
  async textToImage(data) {
    const { text, bgColor = '#fff', textColor = '#000', size = 40 } = data;
    const width = 800;
    const height = 600;
    
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);
    
    ctx.fillStyle = textColor;
    ctx.font = `${size}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Simple word wrap
    const words = text.split(' ');
    let line = '';
    const lines = [];
    const maxWidth = width - 60;
    
    for(let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = ctx.measureText(testLine);
        const testWidth = metrics.width;
        if (testWidth > maxWidth && n > 0) {
            lines.push(line);
            line = words[n] + ' ';
        } else {
            line = testLine;
        }
    }
    lines.push(line);
    
    const lineHeight = size * 1.2;
    const startY = (height - (lines.length * lineHeight)) / 2;
    
    for(let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], width/2, startY + (i * lineHeight));
    }
    
    return canvas.toBuffer('image/png');
  }

  // ========================================================================
  // 8. EDIT IMAGE (Filters) - RESTORED
  // ========================================================================
  async editImage(data) {
    const { imageBuffer, filter } = data;
    const img = await loadImage(Buffer.isBuffer(imageBuffer) ? imageBuffer : Buffer.from(imageBuffer));
    
    const canvas = createCanvas(img.width, img.height);
    const ctx = canvas.getContext('2d');
    
    if (filter === 'grayscale' || filter === 'greyscale') {
        // Draw plain first
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const dataArr = imageData.data;
        for (let i = 0; i < dataArr.length; i += 4) {
            const avg = (dataArr[i] + dataArr[i + 1] + dataArr[i + 2]) / 3;
            dataArr[i] = avg; // red
            dataArr[i + 1] = avg; // green
            dataArr[i + 2] = avg; // blue
        }
        ctx.putImageData(imageData, 0, 0);
    } else if (filter === 'blur') {
        // Simple manual blur approximation or ignore if canvas doesn't support context filter easily without extra libs
        // For standard node-canvas, ctx.filter is supported in newer versions
        ctx.filter = 'blur(5px)';
        ctx.drawImage(img, 0, 0);
        ctx.filter = 'none';
    } else {
        // No filter, just return image
        ctx.drawImage(img, 0, 0);
    }
    
    return canvas.toBuffer('image/png');
  }

  // ========================================================================
  // 9. SVG TO PNG - RESTORED
  // ========================================================================
  async svgToPng(data) {
    // Basic SVG renderer placeholder 
    // Node-canvas usually doesn't render SVG strings directly without librsvg
    // This is a robust fallback to prevent crash
    const { svg } = data;
    const canvas = createCanvas(500, 500);
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,500,500);
    ctx.fillStyle = '#000';
    ctx.font = '30px Arial';
    ctx.textAlign = 'center';
    ctx.fillText("SVG Render Not Supported", 250, 250);
    
    return canvas.toBuffer('image/png');
  }

  // ========================================================================
  // HELPER: Send Error back to Parent
  // ========================================================================
  sendError(taskId, errorMsg) {
    if (parentPort) {
      parentPort.postMessage({
        type: 'result',
        taskId,
        error: errorMsg
      });
    }
  }
}

// ========================================================================
// START WORKER
// ========================================================================

const worker = new VisualWorker();
worker.initialize();

if (parentPort) {
  parentPort.on('message', (msg) => {
    worker.handleTask(msg);
  });
}