import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, 'uploads');
const chunksDir = path.resolve(uploadsDir, 'chunks');
const dataDir = path.resolve(__dirname, 'data');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(chunksDir)) {
  fs.mkdirSync(chunksDir, { recursive: true });
}
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Multer storage for direct uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + '-' + file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_'));
    }
  }),
  limits: { fileSize: 500 * 1024 * 1024 } // 500MB
});

// Multer storage for chunked uploads (write to temp file first so req.body is always parsed before final naming)
const chunkUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, chunksDir),
    filename: (req, file, cb) => {
      cb(null, `tmp_${Date.now()}_${Math.round(Math.random() * 1e9)}`);
    }
  }),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB max per chunk
});

interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  password?: string;
  avatar: string;
  bio: string;
  followersCount: number;
  followingCount: number;
  verified?: boolean;
}

interface Video {
  id: string;
  userId: string;
  videoUrl: string;
  thumbnailUrl: string;
  caption: string;
  hashtags: string[];
  musicTitle: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  viewsCount?: number;
  createdAt: string;
  isDemo?: boolean;
}

interface Comment {
  id: string;
  videoId: string;
  userId: string;
  text: string;
  likesCount: number;
  createdAt: string;
}

interface Notification {
  id: string;
  userId: string;
  type: 'like' | 'comment' | 'follow' | 'mention';
  actorId: string;
  videoId?: string;
  text: string;
  read: boolean;
  createdAt: string;
}

// Initial seeding data
const initialUsers: User[] = [
  {
    id: 'u1',
    username: 'alex_dance',
    name: 'Alex Rivera',
    email: 'alex@vezlix.com',
    password: 'password123',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    bio: 'Professional dancer & choreographer 💃 #dance #vezlix',
    followersCount: 142000,
    followingCount: 342,
    verified: true
  },
  {
    id: 'u2',
    username: 'sarah_travels',
    name: 'Sarah Jenkins',
    email: 'sarah@vezlix.com',
    password: 'password123',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    bio: 'Traveling the world 30 seconds at a time ✈️🌍',
    followersCount: 89300,
    followingCount: 512,
    verified: true
  },
  {
    id: 'u3',
    username: 'tech_guru',
    name: 'Marcus Chen',
    email: 'marcus@vezlix.com',
    password: 'password123',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    bio: 'Gadgets, coding & futuristic gear ⚡️💻',
    followersCount: 230400,
    followingCount: 180,
    verified: true
  },
  {
    id: 'u4',
    username: 'chef_elena',
    name: 'Elena Rostova',
    email: 'elena@vezlix.com',
    password: 'password123',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    bio: 'Quick 1-minute gourmet recipes 🍳🔥',
    followersCount: 512000,
    followingCount: 89,
    verified: true
  }
];

const initialVideos: Video[] = [
  {
    id: 'v1',
    userId: 'u1',
    videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80',
    caption: 'New choreography challenge! Try this out and duet me 🔥👇 #dance #challenge #vezlix',
    hashtags: ['dance', 'challenge', 'vezlix'],
    musicTitle: 'Original Sound - Alex Rivera',
    likesCount: 12450,
    commentsCount: 342,
    sharesCount: 1280,
    viewsCount: 45200,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    isDemo: true
  },
  {
    id: 'v2',
    userId: 'u2',
    videoUrl: 'https://www.w3schools.com/html/movie.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600&auto=format&fit=crop&q=80',
    caption: 'Hidden gems in the mountains you need to visit before summer ends 🏔️✨ #travel #nature',
    hashtags: ['travel', 'nature', 'exploration'],
    musicTitle: 'Ambient Dream - Travel Vibes',
    likesCount: 8920,
    commentsCount: 184,
    sharesCount: 910,
    viewsCount: 32100,
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    isDemo: true
  },
  {
    id: 'v3',
    userId: 'u3',
    videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=600&auto=format&fit=crop&q=80',
    caption: 'Testing the ultimate transparent OLED monitor setup! 🖥️✨ #tech #gadgets #desksetup',
    hashtags: ['tech', 'gadgets', 'desksetup'],
    musicTitle: 'Cyberpunk Beat - Tech Guru',
    likesCount: 34100,
    commentsCount: 1205,
    sharesCount: 4520,
    viewsCount: 89400,
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    isDemo: true
  },
  {
    id: 'v4',
    userId: 'u4',
    videoUrl: 'https://www.w3schools.com/html/movie.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&auto=format&fit=crop&q=80',
    caption: '3-ingredient crispy truffle fries in under 5 minutes! 🍟🤤 #food #recipe #chef',
    hashtags: ['food', 'recipe', 'chef'],
    musicTitle: 'Cooking Jazz - Chef Elena',
    likesCount: 45200,
    commentsCount: 890,
    sharesCount: 6700,
    viewsCount: 124000,
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    isDemo: true
  }
];

const loadData = (filename: string, defaultVal: any) => {
  const filePath = path.join(dataDir, filename);
  if (fs.existsSync(filePath)) {
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch (e) {
      return defaultVal;
    }
  }
  return defaultVal;
};

const saveData = (filename: string, data: any) => {
  const filePath = path.join(dataDir, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};

let users: User[] = loadData('users.json', initialUsers);
let videos: Video[] = loadData('videos.json', initialVideos);
let comments: Comment[] = loadData('comments.json', []);
let likes: { userId: string; videoId: string }[] = loadData('likes.json', []);
let follows: { followerId: string; followingId: string }[] = loadData('follows.json', []);
let favorites: { userId: string; videoId: string }[] = loadData('favorites.json', []);
let notifications: Notification[] = loadData('notifications.json', []);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '100mb' }));
  app.use(express.urlencoded({ extended: true, limit: '100mb' }));

  // Static uploads with Range Request support
  app.use('/uploads', express.static(uploadsDir, {
    acceptRanges: true,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.mp4') || filePath.endsWith('.webm') || filePath.endsWith('.mov')) {
        res.setHeader('Content-Type', 'video/mp4');
      }
      res.setHeader('Accept-Ranges', 'bytes');
    }
  }));

  // Video streaming route supporting HTTP Range Requests (206 Partial Content)
  app.get('/api/stream/:filename', (req, res) => {
    const filename = req.params.filename.replace(/[^a-zA-Z0-9._-]/g, '');
    const videoPath = path.join(uploadsDir, filename);

    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (start >= fileSize) {
        res.status(416).send('Requested range not satisfiable\n' + start + ' >= ' + fileSize);
        return;
      }

      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(videoPath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'video/mp4',
      };

      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Content-Type': 'video/mp4',
        'Accept-Ranges': 'bytes'
      };
      res.writeHead(200, head);
      fs.createReadStream(videoPath).pipe(res);
    }
  });

  // Auth Register
  app.post('/api/auth/register', (req, res) => {
    const { username, name, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    if (users.some(u => u.username === username || u.email === email)) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }
    const newUser: User = {
      id: 'u_' + Date.now(),
      username: username.toLowerCase().replace(/[^a-z0-9_]/g, ''),
      name: name || username,
      email,
      password,
      avatar: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
      bio: 'New VEZLIX creator 🚀',
      followersCount: 0,
      followingCount: 0
    };
    users.push(newUser);
    saveData('users.json', users);
    const { password: _, ...userWithoutPassword } = newUser;
    res.json({ user: userWithoutPassword, token: 'token_' + newUser.id });
  });

  // Auth Login
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email || u.username === email);
    if (!user || (user.password && user.password !== password)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const { password: _, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword, token: 'token_' + user.id });
  });

  // Get current user
  app.get('/api/auth/me', (req, res) => {
    const authHeader = req.headers.authorization;
    const userId = authHeader ? authHeader.replace('Bearer token_', '') : 'u1';
    const user = users.find(u => u.id === userId) || users[0];
    const { password: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  // Get Videos Feed
  app.get('/api/videos', (req, res) => {
    const feed = req.query.feed as string || 'forYou';
    const tag = req.query.tag as string;
    const profileUserId = req.query.userId as string;
    const currentUserId = req.headers.authorization ? req.headers.authorization.replace('Bearer token_', '') : 'u1';

    let resultVideos = [...videos];

    if (profileUserId) {
      resultVideos = resultVideos.filter(v => v.userId === profileUserId);
    } else if (tag) {
      resultVideos = resultVideos.filter(v => v.hashtags.includes(tag.toLowerCase().replace('#', '')));
    } else if (feed === 'following') {
      const followingIds = follows.filter(f => f.followerId === currentUserId).map(f => f.followingId);
      resultVideos = resultVideos.filter(v => followingIds.includes(v.userId) || v.userId === currentUserId);
    }

    const enriched = resultVideos.map(v => {
      const u = users.find(user => user.id === v.userId) || users[0];
      const isLiked = likes.some(l => l.userId === currentUserId && l.videoId === v.id);
      const isFavorited = favorites.some(f => f.userId === currentUserId && f.videoId === v.id);
      const isFollowing = follows.some(f => f.followerId === currentUserId && f.followingId === v.userId);
      return {
        ...v,
        viewsCount: v.viewsCount || 0,
        user: {
          id: u.id,
          username: u.username,
          name: u.name,
          avatar: u.avatar,
          verified: u.verified,
          isFollowing
        },
        isLiked,
        isFavorited
      };
    });

    res.json(enriched);
  });

  const sanitizeUploadId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '');

  const getSessionDir = (uploadId: string) => {
    const safeId = sanitizeUploadId(uploadId);
    const dir = path.join(chunksDir, safeId);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return dir;
  };

  // Check uploaded chunks for resumability (verifies non-empty chunks on disk)
  app.get('/api/upload/status/:uploadId/:totalChunks', (req, res) => {
    const { uploadId, totalChunks } = req.params;
    const tChunks = parseInt(totalChunks, 10);
    const safeId = sanitizeUploadId(uploadId);
    const sessionDir = path.join(chunksDir, safeId);
    const uploadedChunks: number[] = [];

    if (fs.existsSync(sessionDir)) {
      for (let i = 0; i < tChunks; i++) {
        const chunkPath = path.join(sessionDir, `chunk_${i}`);
        if (fs.existsSync(chunkPath)) {
          const stat = fs.statSync(chunkPath);
          if (stat.size > 0) {
            uploadedChunks.push(i);
          }
        }
      }
    }
    res.json({ uploadId: safeId, uploadedChunks });
  });

  // Explicit user cancellation: clean up incomplete session chunks ONLY on user cancel
  app.delete('/api/upload/session/:uploadId', (req, res) => {
    const safeId = sanitizeUploadId(req.params.uploadId);
    const sessionDir = path.join(chunksDir, safeId);
    if (fs.existsSync(sessionDir)) {
      fs.rmSync(sessionDir, { recursive: true, force: true });
    }
    res.json({ success: true, cancelled: safeId });
  });

  // Helper to assemble and verify chunks synchronously & safely
  const assembleAndVerifyUpload = (uploadId: string, totalChunks: number, fileName: string, expectedSize?: number) => {
    const safeId = sanitizeUploadId(uploadId);
    const sessionDir = path.join(chunksDir, safeId);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const safeFileName = (fileName || 'video.mp4').replace(/[^a-zA-Z0-9._-]/g, '_');
    const finalFilename = `${uniqueSuffix}-${safeFileName}`;
    const finalFilePath = path.join(uploadsDir, finalFilename);

    // First verify all chunks exist and are non-empty before touching final file
    let totalBytes = 0;
    for (let i = 0; i < totalChunks; i++) {
      const chunkPath = path.join(sessionDir, `chunk_${i}`);
      if (!fs.existsSync(chunkPath)) {
        throw new Error(`Missing chunk ${i} during assembly`);
      }
      const chunkStat = fs.statSync(chunkPath);
      if (chunkStat.size === 0) {
        throw new Error(`Chunk ${i} is empty (0 bytes)`);
      }
      totalBytes += chunkStat.size;
    }

    if (expectedSize && totalBytes !== expectedSize) {
      throw new Error(`Assembled size mismatch: expected ${expectedSize} bytes, got ${totalBytes} bytes`);
    }

    // Write chunks sequentially using synchronous file descriptors (zero stream race condition, low memory)
    const fd = fs.openSync(finalFilePath, 'w');
    try {
      for (let i = 0; i < totalChunks; i++) {
        const chunkPath = path.join(sessionDir, `chunk_${i}`);
        const chunkBuffer = fs.readFileSync(chunkPath);
        fs.writeSync(fd, chunkBuffer, 0, chunkBuffer.length, null);
      }
    } finally {
      fs.closeSync(fd);
    }

    // Verify final file on disk
    if (!fs.existsSync(finalFilePath)) {
      throw new Error('Final assembled video file not found on disk');
    }
    const finalStat = fs.statSync(finalFilePath);
    if (finalStat.size === 0 || (expectedSize && finalStat.size !== expectedSize) || finalStat.size !== totalBytes) {
      fs.unlinkSync(finalFilePath);
      throw new Error(`Final file verification failed (size: ${finalStat.size})`);
    }

    // Only clean up chunk session AFTER final file is verified
    fs.rmSync(sessionDir, { recursive: true, force: true });

    return {
      url: `/uploads/${finalFilename}`,
      size: finalStat.size,
      verified: true
    };
  };

  // Chunked Upload Endpoint: stores & verifies each individual chunk
  app.post('/api/upload/chunk', chunkUpload.single('chunk'), (req, res) => {
    const uploadId = (req.body.uploadId || req.headers['x-upload-id']) as string;
    const chunkIndexRaw = (req.body.chunkIndex ?? req.headers['x-chunk-index']) as string;
    const totalChunksRaw = (req.body.totalChunks ?? req.headers['x-total-chunks']) as string;
    const fileName = (req.body.fileName || req.headers['x-file-name'] || 'video.mp4') as string;
    const deferFinalize = req.body.deferFinalize === 'true';

    if (!req.file) {
      return res.status(400).json({ error: 'No chunk payload received' });
    }

    if (!uploadId || chunkIndexRaw === undefined || !totalChunksRaw) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Missing chunk metadata (uploadId, chunkIndex, totalChunks)' });
    }

    const cIndex = parseInt(chunkIndexRaw, 10);
    const tChunks = parseInt(totalChunksRaw, 10);

    if (isNaN(cIndex) || isNaN(tChunks) || cIndex < 0 || cIndex >= tChunks) {
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Invalid chunk index or total chunks' });
    }

    try {
      const sessionDir = getSessionDir(uploadId);
      const targetChunkPath = path.join(sessionDir, `chunk_${cIndex}`);

      // Atomically move temp file into verified chunk slot
      fs.renameSync(req.file.path, targetChunkPath);

      if (!fs.existsSync(targetChunkPath)) {
        return res.status(500).json({ error: `Failed to verify chunk ${cIndex} on disk` });
      }
      const stat = fs.statSync(targetChunkPath);
      if (stat.size === 0) {
        fs.unlinkSync(targetChunkPath);
        return res.status(400).json({ error: `Uploaded chunk ${cIndex} is 0 bytes` });
      }

      // Support single-call finalize on last chunk if deferFinalize is not set
      if (!deferFinalize && cIndex === tChunks - 1) {
        const expectedSize = req.body.totalSize ? parseInt(req.body.totalSize, 10) : undefined;
        const result = assembleAndVerifyUpload(uploadId, tChunks, fileName, expectedSize);
        return res.json(result);
      }

      res.json({ success: true, chunkReceived: cIndex, size: stat.size });
    } catch (err: any) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(500).json({ error: err.message || 'Chunk storage failed' });
    }
  });

  // Explicit Finalize Endpoint: verifies all chunks, assembles, and verifies final file size
  app.post('/api/upload/finalize', (req, res) => {
    const { uploadId, totalChunks, fileName, totalSize } = req.body;
    if (!uploadId || !totalChunks || !fileName) {
      return res.status(400).json({ error: 'Missing finalize metadata' });
    }
    const tChunks = parseInt(totalChunks, 10);
    const expectedSize = totalSize ? parseInt(totalSize, 10) : undefined;

    try {
      const result = assembleAndVerifyUpload(uploadId, tChunks, fileName, expectedSize);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Failed to finalize video upload' });
    }
  });

  // Standard Video Upload endpoint with verification
  app.post('/api/upload', upload.single('video'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file uploaded' });
    }
    if (!fs.existsSync(req.file.path)) {
      return res.status(500).json({ error: 'Failed to write uploaded video file to disk storage' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ url: fileUrl, size: req.file.size });
  });

  // Create Video
  app.post('/api/videos', (req, res) => {
    const currentUserId = req.headers.authorization ? req.headers.authorization.replace('Bearer token_', '') : 'u1';
    const { videoUrl, caption, musicTitle, thumbnailUrl } = req.body;

    if (!videoUrl) {
      return res.status(400).json({ error: 'Video URL is required' });
    }

    const hashtags = (caption || '').match(/#[a-zA-Z0-9_]+/g)?.map((t: string) => t.replace('#', '').toLowerCase()) || [];

    const newVideo: Video = {
      id: 'v_' + Date.now(),
      userId: currentUserId,
      videoUrl,
      thumbnailUrl: thumbnailUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
      caption: caption || '',
      hashtags,
      musicTitle: musicTitle || 'Original Sound - VEZLIX Creator',
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      viewsCount: 1,
      createdAt: new Date().toISOString(),
      isDemo: false
    };

    videos.unshift(newVideo);
    saveData('videos.json', videos);
    res.json(newVideo);
  });

  // View Counter
  app.post('/api/videos/:id/view', (req, res) => {
    const videoId = req.params.id;
    const video = videos.find(v => v.id === videoId);
    if (video) {
      video.viewsCount = (video.viewsCount || 0) + 1;
      saveData('videos.json', videos);
      res.json({ viewsCount: video.viewsCount });
    } else {
      res.status(404).json({ error: 'Video not found' });
    }
  });

  // Like / Unlike Video
  app.post('/api/videos/:id/like', (req, res) => {
    const videoId = req.params.id;
    const currentUserId = req.headers.authorization ? req.headers.authorization.replace('Bearer token_', '') : 'u1';

    const video = videos.find(v => v.id === videoId);
    if (!video) return res.status(404).json({ error: 'Video not found' });

    const existingIndex = likes.findIndex(l => l.userId === currentUserId && l.videoId === videoId);
    let isLiked = false;

    if (existingIndex >= 0) {
      likes.splice(existingIndex, 1);
      video.likesCount = Math.max(0, video.likesCount - 1);
    } else {
      likes.push({ userId: currentUserId, videoId });
      video.likesCount += 1;
      isLiked = true;

      if (video.userId !== currentUserId) {
        notifications.unshift({
          id: 'n_' + Date.now(),
          userId: video.userId,
          type: 'like',
          actorId: currentUserId,
          videoId: video.id,
          text: 'liked your video.',
          read: false,
          createdAt: new Date().toISOString()
        });
      }
    }

    saveData('likes.json', likes);
    saveData('videos.json', videos);
    saveData('notifications.json', notifications);

    res.json({ likesCount: video.likesCount, isLiked });
  });

  // Favorite / Bookmark Video
  app.post('/api/videos/:id/favorite', (req, res) => {
    const videoId = req.params.id;
    const currentUserId = req.headers.authorization ? req.headers.authorization.replace('Bearer token_', '') : 'u1';

    const video = videos.find(v => v.id === videoId);
    if (!video) return res.status(404).json({ error: 'Video not found' });

    const existingIndex = favorites.findIndex(f => f.userId === currentUserId && f.videoId === videoId);
    let isFavorited = false;

    if (existingIndex >= 0) {
      favorites.splice(existingIndex, 1);
    } else {
      favorites.push({ userId: currentUserId, videoId });
      isFavorited = true;
    }

    saveData('favorites.json', favorites);
    res.json({ isFavorited });
  });

  // Get User Favorites
  app.get('/api/users/:id/favorites', (req, res) => {
    const userId = req.params.id;
    const userFavIds = favorites.filter(f => f.userId === userId).map(f => f.videoId);
    const favVideos = videos.filter(v => userFavIds.includes(v.id));
    res.json(favVideos);
  });

  // Get Comments for Video
  app.get('/api/videos/:id/comments', (req, res) => {
    const videoId = req.params.id;
    const vidComments = comments.filter(c => c.videoId === videoId);
    const enriched = vidComments.map(c => {
      const u = users.find(user => user.id === c.userId) || users[0];
      return {
        ...c,
        user: {
          id: u.id,
          username: u.username,
          name: u.name,
          avatar: u.avatar
        }
      };
    });
    res.json(enriched);
  });

  // Post Comment
  app.post('/api/videos/:id/comments', (req, res) => {
    const videoId = req.params.id;
    const currentUserId = req.headers.authorization ? req.headers.authorization.replace('Bearer token_', '') : 'u1';
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Comment text cannot be empty' });
    }

    const video = videos.find(v => v.id === videoId);
    if (!video) return res.status(404).json({ error: 'Video not found' });

    const newComment: Comment = {
      id: 'c_' + Date.now(),
      videoId,
      userId: currentUserId,
      text: text.trim(),
      likesCount: 0,
      createdAt: new Date().toISOString()
    };

    comments.push(newComment);
    video.commentsCount += 1;

    if (video.userId !== currentUserId) {
      notifications.unshift({
        id: 'n_' + Date.now(),
        userId: video.userId,
        type: 'comment',
        actorId: currentUserId,
        videoId: video.id,
        text: `commented: "${text.substring(0, 30)}..."`,
        read: false,
        createdAt: new Date().toISOString()
      });
    }

    saveData('comments.json', comments);
    saveData('videos.json', videos);
    saveData('notifications.json', notifications);

    const u = users.find(user => user.id === currentUserId) || users[0];
    res.json({
      ...newComment,
      user: {
        id: u.id,
        username: u.username,
        name: u.name,
        avatar: u.avatar
      }
    });
  });

  // Follow / Unfollow User
  app.post('/api/users/:id/follow', (req, res) => {
    const targetUserId = req.params.id;
    const currentUserId = req.headers.authorization ? req.headers.authorization.replace('Bearer token_', '') : 'u1';

    if (targetUserId === currentUserId) {
      return res.status(400).json({ error: 'Cannot follow yourself' });
    }

    const targetUser = users.find(u => u.id === targetUserId);
    const currentUser = users.find(u => u.id === currentUserId);
    if (!targetUser || !currentUser) return res.status(404).json({ error: 'User not found' });

    const existingIndex = follows.findIndex(f => f.followerId === currentUserId && f.followingId === targetUserId);
    let isFollowing = false;

    if (existingIndex >= 0) {
      follows.splice(existingIndex, 1);
      targetUser.followersCount = Math.max(0, targetUser.followersCount - 1);
      currentUser.followingCount = Math.max(0, currentUser.followingCount - 1);
    } else {
      follows.push({ followerId: currentUserId, followingId: targetUserId });
      targetUser.followersCount += 1;
      currentUser.followingCount += 1;
      isFollowing = true;

      notifications.unshift({
        id: 'n_' + Date.now(),
        userId: targetUserId,
        type: 'follow',
        actorId: currentUserId,
        text: 'started following you.',
        read: false,
        createdAt: new Date().toISOString()
      });
    }

    saveData('follows.json', follows);
    saveData('users.json', users);
    saveData('notifications.json', notifications);

    res.json({ isFollowing, followersCount: targetUser.followersCount });
  });

  // Get User Profile
  app.get('/api/users/:id', (req, res) => {
    const userId = req.params.id;
    const currentUserId = req.headers.authorization ? req.headers.authorization.replace('Bearer token_', '') : 'u1';
    const user = users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const isFollowing = follows.some(f => f.followerId === currentUserId && f.followingId === userId);
    const { password: _, ...userWithoutPassword } = user;
    res.json({ ...userWithoutPassword, isFollowing });
  });

  // Update User Profile
  app.put('/api/users/profile', (req, res) => {
    const currentUserId = req.headers.authorization ? req.headers.authorization.replace('Bearer token_', '') : 'u1';
    const { name, bio, avatar } = req.body;
    const user = users.find(u => u.id === currentUserId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (name) user.name = name;
    if (bio !== undefined) user.bio = bio;
    if (avatar) user.avatar = avatar;

    saveData('users.json', users);
    const { password: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  // Explore & Search
  app.get('/api/explore', (req, res) => {
    const query = (req.query.q as string || '').toLowerCase();
    const trendingTags = ['dance', 'travel', 'tech', 'food', 'challenge', 'nature', 'music', 'comedy'];

    let filteredVideos = videos;
    let filteredUsers = users;

    if (query) {
      filteredVideos = videos.filter(v => 
        v.caption.toLowerCase().includes(query) || 
        v.hashtags.some(t => t.includes(query)) ||
        v.musicTitle.toLowerCase().includes(query)
      );
      filteredUsers = users.filter(u => 
        u.username.toLowerCase().includes(query) || 
        u.name.toLowerCase().includes(query)
      );
    }

    res.json({
      trendingTags,
      videos: filteredVideos,
      users: filteredUsers
    });
  });

  // Notifications
  app.get('/api/notifications', (req, res) => {
    const currentUserId = req.headers.authorization ? req.headers.authorization.replace('Bearer token_', '') : 'u1';
    const userNotifs = notifications.filter(n => n.userId === currentUserId);
    const enriched = userNotifs.map(n => {
      const actor = users.find(u => u.id === n.actorId) || users[0];
      return {
        ...n,
        actor: {
          id: actor.id,
          username: actor.username,
          name: actor.name,
          avatar: actor.avatar
        }
      };
    });
    res.json(enriched);
  });

  app.put('/api/notifications/read-all', (req, res) => {
    const currentUserId = req.headers.authorization ? req.headers.authorization.replace('Bearer token_', '') : 'u1';
    notifications.forEach(n => {
      if (n.userId === currentUserId) n.read = true;
    });
    saveData('notifications.json', notifications);
    res.json({ success: true });
  });

  // Delete video endpoint
  app.delete('/api/videos/:id', (req, res) => {
    const videoId = req.params.id;
    const currentUserId = req.headers.authorization ? req.headers.authorization.replace('Bearer token_', '') : 'u1';
    const index = videos.findIndex(v => v.id === videoId);
    if (index < 0) return res.status(404).json({ error: 'Video not found' });
    if (videos[index].userId !== currentUserId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    videos.splice(index, 1);
    saveData('videos.json', videos);
    res.json({ success: true });
  });

  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'spa'
  });
  app.use(vite.middlewares);

  // Global error handler for Multer/Upload errors so JSON is always returned
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    }
    if (err) {
      return res.status(500).json({ error: err.message || 'Internal server error' });
    }
    next();
  });

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`VEZLIX Full-Stack Server running on http://localhost:${PORT}`);
  });
  server.setTimeout(0); // Never auto-abort slow uploads
  server.requestTimeout = 0; // Disable Node requestTimeout for large/slow mobile uploads
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
}

startServer();
