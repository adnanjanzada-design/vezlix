/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Home,
  Compass,
  PlusSquare,
  Bell,
  User as UserIcon,
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  Music,
  Search,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Camera,
  Upload,
  Settings,
  LogOut,
  Check,
  ArrowLeft,
  Send,
  Trash2,
  Sparkles,
  Lock,
  Mail,
  UserPlus,
  Flame,
  Globe,
  MoreVertical,
  AlertCircle,
  RefreshCw,
  X
} from 'lucide-react';

interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  avatar: string;
  bio: string;
  followersCount: number;
  followingCount: number;
  verified?: boolean;
  isFollowing?: boolean;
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
  user: {
    id: string;
    username: string;
    name: string;
    avatar: string;
    verified?: boolean;
    isFollowing?: boolean;
  };
  isLiked?: boolean;
  isFavorited?: boolean;
}

interface Comment {
  id: string;
  videoId: string;
  userId: string;
  text: string;
  likesCount: number;
  createdAt: string;
  user: {
    id: string;
    username: string;
    name: string;
    avatar: string;
  };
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
  actor: {
    id: string;
    username: string;
    name: string;
    avatar: string;
  };
}

interface FloatingHeart {
  id: number;
  x: number;
  y: number;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [token, setToken] = useState<string>(() => localStorage.getItem('vezlix_token') || 'token_u1');
  const [activeTab, setActiveTab] = useState<'home' | 'explore' | 'upload' | 'inbox' | 'profile'>('home');
  const [feedType, setFeedType] = useState<'forYou' | 'following'>('forYou');
  const [videos, setVideos] = useState<Video[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showPlayPauseIcon, setShowPlayPauseIcon] = useState<'play' | 'pause' | null>(null);
  const [videoProgress, setVideoProgress] = useState(0);

  // Floating Hearts on Double Tap
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeart[]>([]);
  const lastTapRef = useRef<number>(0);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals & Drawers
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showCommentsModal, setShowCommentsModal] = useState(false);
  const [selectedVideoForComments, setSelectedVideoForComments] = useState<Video | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Profile Sub-Tabs
  const [profileTab, setProfileTab] = useState<'videos' | 'favorites'>('videos');
  const [favoriteVideos, setFavoriteVideos] = useState<Video[]>([]);

  // Auth form state
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [authError, setAuthError] = useState('');

  // Profile Edit form state
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState('');

  // Upload state
  type UploadPhase = 'Idle' | 'Uploading' | 'Paused' | 'Reconnecting' | 'Resuming' | 'Finalizing' | 'Completed' | 'Cancelled' | 'Error';
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState('');
  const [uploadVideoUrl, setUploadVideoUrl] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadMusic, setUploadMusic] = useState('Original Sound - VEZLIX Creator');
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadPaused, setIsUploadPaused] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [uploadPhase, setUploadPhase] = useState<UploadPhase>('Idle');
  const [uploadChunkStats, setUploadChunkStats] = useState<{ uploaded: number; total: number }>({ uploaded: 0, total: 0 });
  const isCancelledRef = useRef(false);
  const isPausedRef = useRef(false);
  const activeXhrRef = useRef<XMLHttpRequest | null>(null);
  const activeUploadIdRef = useRef<string | null>(null);
  const resumeResolverRef = useRef<(() => void) | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  // Explore & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [exploreData, setExploreData] = useState<{ trendingTags: string[]; videos: Video[]; users: User[] }>({
    trendingTags: [],
    videos: [],
    users: []
  });

  // Notifications & Profile View
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [profileVideos, setProfileVideos] = useState<Video[]>([]);
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);

  const videoRefs = useRef<{ [key: string]: HTMLVideoElement | null }>({});
  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const [videoLoading, setVideoLoading] = useState<{ [id: string]: boolean }>({});
  const [videoError, setVideoError] = useState<{ [id: string]: boolean }>({});

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Scroll snap detection
  useEffect(() => {
    const container = feedContainerRef.current;
    if (!container) return;

    let timeoutId: any = null;
    const handleScroll = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const index = Math.round(container.scrollTop / container.clientHeight);
        if (index >= 0 && index < videos.length && index !== currentVideoIndex) {
          setCurrentVideoIndex(index);
          setIsPlaying(true);
        }
      }, 50);
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', handleScroll);
      clearTimeout(timeoutId);
    };
  }, [videos.length, currentVideoIndex]);

  // Create & revoke preview URL only when uploadFile changes (prevents flicker & memory leaks on progress ticks)
  useEffect(() => {
    if (!uploadFile) {
      setUploadPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(uploadFile);
    setUploadPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [uploadFile]);

  // Warn only if closing tab during an active upload (never cancel server session on unload)
  useEffect(() => {
    if (!isUploading) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isUploading]);

  // Fetch current user on mount or token change
  useEffect(() => {
    fetchCurrentUser();
  }, [token]);

  // Fetch videos on feed change or tab
  useEffect(() => {
    if (activeTab === 'home') {
      fetchVideos();
    } else if (activeTab === 'explore') {
      fetchExploreData();
    } else if (activeTab === 'inbox') {
      fetchNotifications();
    } else if (activeTab === 'profile') {
      fetchProfileData(viewingUserId || currentUser?.id);
    }
  }, [activeTab, feedType, viewingUserId]);

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data);
        setEditName(data.name || '');
        setEditBio(data.bio || '');
        setEditAvatar(data.avatar || '');
      } else {
        localStorage.removeItem('vezlix_token');
        setToken('token_u1');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchVideos = async () => {
    try {
      const res = await fetch(`/api/videos?feed=${feedType}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setVideos(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchExploreData = async (q = '') => {
    try {
      const res = await fetch(`/api/explore?q=${encodeURIComponent(q)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setExploreData(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchProfileData = async (userId?: string) => {
    const id = userId || currentUser?.id || 'u1';
    try {
      const userRes = await fetch(`/api/users/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (userRes.ok) {
        const uData = await userRes.json();
        setProfileUser(uData);
      }
      const vidRes = await fetch(`/api/videos?userId=${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (vidRes.ok) {
        const vData = await vidRes.json();
        setProfileVideos(vData);
      }
      // Fetch favorites
      const favRes = await fetch(`/api/users/${id}/favorites`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (favRes.ok) {
        const fData = await favRes.json();
        setFavoriteVideos(fData);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Video autoplay & view counter on active index change
  useEffect(() => {
    videos.forEach((vid, idx) => {
      const el = videoRefs.current[vid.id];
      if (el) {
        if (idx === currentVideoIndex && isPlaying && activeTab === 'home') {
          el.play().catch(() => {});
          // Send view count hit
          fetch(`/api/videos/${vid.id}/view`, { method: 'POST' }).catch(() => {});
        } else {
          el.pause();
        }
      }
    });
  }, [currentVideoIndex, videos, isPlaying, activeTab]);

  // Video time update for progress bar
  const handleTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    if (video.duration) {
      const prog = (video.currentTime / video.duration) * 100;
      setVideoProgress(prog);
    }
  };

  // Single Tap Play/Pause and Double Tap Heart
  const handleVideoTouchOrClick = (e: React.MouseEvent<HTMLDivElement>, video: Video) => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;

    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      // Double tap detected: Add heart animation and like video
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const heartId = Date.now() + Math.random();
      setFloatingHearts(prev => [...prev, { id: heartId, x, y }]);
      setTimeout(() => {
        setFloatingHearts(prev => prev.filter(h => h.id !== heartId));
      }, 800);

      if (!video.isLiked) {
        handleLike(video.id);
      }
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
      // Delay single tap play/pause toggle
      setTimeout(() => {
        if (lastTapRef.current !== 0) {
          const nextState = !isPlaying;
          setIsPlaying(nextState);
          setShowPlayPauseIcon(nextState ? 'play' : 'pause');
          setTimeout(() => setShowPlayPauseIcon(null), 500);
          lastTapRef.current = 0;
        }
      }, 250);
    }
  };

  const handleLike = async (videoId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res = await fetch(`/api/videos/${videoId}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setVideos(prev =>
          prev.map(v => (v.id === videoId ? { ...v, likesCount: data.likesCount, isLiked: data.isLiked } : v))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFavorite = async (videoId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res = await fetch(`/api/videos/${videoId}/favorite`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setVideos(prev =>
          prev.map(v => (v.id === videoId ? { ...v, isFavorited: data.isFavorited } : v))
        );
        showToast(data.isFavorited ? 'Added to Favorites!' : 'Removed from Favorites');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleShare = async (video: Video, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `VEZLIX - @${video.user.username}`,
          text: video.caption,
          url: window.location.href
        });
      } catch (err) {
        // User cancelled or share failed
      }
    } else {
      navigator.clipboard?.writeText(window.location.href);
      showToast('Video link copied to clipboard!');
    }
  };

  const handleFollow = async (userId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res = await fetch(`/api/users/${userId}/follow`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setVideos(prev =>
          prev.map(v => (v.userId === userId ? { ...v, user: { ...v.user, isFollowing: data.isFollowing } } : v))
        );
        if (profileUser && profileUser.id === userId) {
          setProfileUser({ ...profileUser, followersCount: data.followersCount, isFollowing: data.isFollowing });
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openComments = async (video: Video, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedVideoForComments(video);
    setShowCommentsModal(true);
    try {
      const res = await fetch(`/api/videos/${video.id}/comments`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setComments(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const postComment = async () => {
    if (!selectedVideoForComments || !newCommentText.trim()) return;
    try {
      const res = await fetch(`/api/videos/${selectedVideoForComments.id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ text: newCommentText })
      });
      if (res.ok) {
        const newC = await res.json();
        setComments(prev => [newC, ...prev]);
        setNewCommentText('');
        setVideos(prev =>
          prev.map(v => (v.id === selectedVideoForComments.id ? { ...v, commentsCount: v.commentsCount + 1 } : v))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLoginOrRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput, password: passwordInput, username: usernameInput, name: nameInput })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('vezlix_token', data.token);
        setToken(data.token);
        setCurrentUser(data.user);
        setShowAuthModal(false);
        showToast('Signed in successfully!');
      } else {
        setAuthError(data.error || 'Authentication failed');
      }
    } catch (err) {
      setAuthError('Network error occurred');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: editName, bio: editBio, avatar: editAvatar })
      });
      if (res.ok) {
        const updated = await res.json();
        setCurrentUser(updated);
        setProfileUser(updated);
        setShowProfileEdit(false);
        showToast('Profile updated!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getUploadIdForFile = (file: File) => {
    const safeName = file.name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
    return `up_${file.size}_${file.lastModified}_${safeName}`;
  };

  const waitWhilePausedOrBackoff = (delayMs: number) => {
    return new Promise<void>(resolve => {
      let timer: ReturnType<typeof setTimeout> | null = null;
      const done = () => {
        if (timer) clearTimeout(timer);
        window.removeEventListener('online', onOnline);
        if (resumeResolverRef.current === done) {
          resumeResolverRef.current = null;
        }
        resolve();
      };
      const onOnline = () => {
        if (!isPausedRef.current && navigator.onLine) {
          done();
        }
      };

      resumeResolverRef.current = done;
      window.addEventListener('online', onOnline);

      // If paused manually, wait indefinitely until resumed or cancelled (no timeout!)
      if (!isPausedRef.current && delayMs > 0) {
        timer = setTimeout(done, delayMs);
      } else if (!isPausedRef.current && delayMs === 0 && navigator.onLine) {
        done();
      }
    });
  };

  const sendChunkWithXhr = (
    formData: FormData,
    headers: Record<string, string>,
    onBytesProgress: (loaded: number) => void
  ): Promise<any> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      activeXhrRef.current = xhr;
      xhr.open('POST', '/api/upload/chunk', true);
      xhr.timeout = 0; // Disable XHR timeout completely so slow mobile uploads never auto-cancel

      Object.entries(headers).forEach(([k, v]) => {
        xhr.setRequestHeader(k, v);
      });

      xhr.upload.onprogress = evt => {
        if (evt.lengthComputable) {
          onBytesProgress(evt.loaded);
        }
      };

      xhr.onload = () => {
        activeXhrRef.current = null;
        let data: any = {};
        try {
          data = JSON.parse(xhr.responseText || '{}');
        } catch {
          data = {};
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data);
        } else {
          const err: any = new Error(data.error || `Server returned ${xhr.status}`);
          err.status = xhr.status;
          reject(err);
        }
      };

      xhr.onerror = () => {
        activeXhrRef.current = null;
        reject(new Error('Network connection interrupted'));
      };

      xhr.onabort = () => {
        activeXhrRef.current = null;
        const err: any = new Error(isCancelledRef.current ? 'UPLOAD_CANCELLED' : 'UPLOAD_PAUSED');
        err.isAbort = true;
        reject(err);
      };

      xhr.send(formData);
    });
  };

  const togglePauseUpload = () => {
    if (!isUploading) return;
    if (isPausedRef.current) {
      isPausedRef.current = false;
      setIsUploadPaused(false);
      setUploadPhase('Resuming');
      setUploadError('');
      resumeResolverRef.current?.();
    } else {
      isPausedRef.current = true;
      setIsUploadPaused(true);
      setUploadPhase('Paused');
      if (activeXhrRef.current) {
        activeXhrRef.current.abort();
      }
    }
  };

  const cancelActiveUpload = async () => {
    isCancelledRef.current = true;
    isPausedRef.current = false;
    setIsUploadPaused(false);
    if (activeXhrRef.current) {
      activeXhrRef.current.abort();
    }
    resumeResolverRef.current?.();

    const uploadIdToDelete = activeUploadIdRef.current;
    activeUploadIdRef.current = null;
    localStorage.removeItem('vezlix_upload_session');

    if (uploadIdToDelete) {
      try {
        await fetch(`/api/upload/session/${uploadIdToDelete}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (e) {
        console.error('Failed to clean up cancelled session:', e);
      }
    }

    setIsUploading(false);
    setUploadProgress(0);
    setUploadChunkStats({ uploaded: 0, total: 0 });
    setUploadPhase('Cancelled');
    setUploadError('');
    showToast('Upload cancelled');
  };

  // Persistent Resumable Chunked Video Upload Handler
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile && !uploadVideoUrl) {
      setUploadError('Please select a video file or record one before publishing.');
      return;
    }

    isCancelledRef.current = false;
    isPausedRef.current = false;
    setIsUploadPaused(false);
    setIsUploading(true);
    setUploadError('');

    try {
      let finalVideoUrl = uploadVideoUrl;

      if (uploadFile) {
        const CHUNK_SIZE = 512 * 1024; // 512KB resilient chunks for mobile & slow networks
        const totalChunks = Math.max(1, Math.ceil(uploadFile.size / CHUNK_SIZE));
        const uploadId = getUploadIdForFile(uploadFile);
        activeUploadIdRef.current = uploadId;

        const saveLocalSession = (verifiedIndices: number[], progressPct: number) => {
          localStorage.setItem(
            'vezlix_upload_session',
            JSON.stringify({
              uploadId,
              fileName: uploadFile.name,
              fileSize: uploadFile.size,
              totalChunks,
              uploadedChunks: verifiedIndices,
              progress: progressPct,
              updatedAt: Date.now()
            })
          );
        };

        const fetchServerVerifiedChunks = async (): Promise<Set<number>> => {
          const statusRes = await fetch(`/api/upload/status/${uploadId}/${totalChunks}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (!statusRes.ok) {
            throw new Error('Could not verify upload session status');
          }
          const statusData = await statusRes.json();
          return new Set<number>(Array.isArray(statusData.uploadedChunks) ? statusData.uploadedChunks : []);
        };

        const getChunkByteSize = (idx: number) => {
          const start = idx * CHUNK_SIZE;
          const end = Math.min(uploadFile.size, start + CHUNK_SIZE);
          return end - start;
        };

        // Check existing verified chunks on server before sending
        let verifiedSet = new Set<number>();
        try {
          verifiedSet = await fetchServerVerifiedChunks();
        } catch {
          verifiedSet = new Set<number>();
        }

        const calcVerifiedBytes = (set: Set<number>) => {
          let bytes = 0;
          set.forEach(idx => {
            bytes += getChunkByteSize(idx);
          });
          return bytes;
        };

        let verifiedBytes = calcVerifiedBytes(verifiedSet);
        const initialPercent = Math.min(90, Math.round((verifiedBytes / uploadFile.size) * 90));
        setUploadChunkStats({ uploaded: verifiedSet.size, total: totalChunks });
        setUploadProgress(initialPercent);
        setUploadPhase(verifiedSet.size > 0 ? 'Resuming' : 'Uploading');
        saveLocalSession(Array.from(verifiedSet), initialPercent);

        for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
          if (isCancelledRef.current) return;
          if (verifiedSet.has(chunkIndex)) continue;

          const start = chunkIndex * CHUNK_SIZE;
          const end = Math.min(uploadFile.size, start + CHUNK_SIZE);
          const chunkBlob = uploadFile.slice(start, end);

          let chunkVerified = false;
          let retryAttempt = 0;

          while (!chunkVerified) {
            if (isCancelledRef.current) return;

            if (isPausedRef.current) {
              setUploadPhase('Paused');
              await waitWhilePausedOrBackoff(0);
              if (isCancelledRef.current) return;
              setUploadPhase('Resuming');
              try {
                verifiedSet = await fetchServerVerifiedChunks();
                verifiedBytes = calcVerifiedBytes(verifiedSet);
                setUploadChunkStats({ uploaded: verifiedSet.size, total: totalChunks });
                if (verifiedSet.has(chunkIndex)) {
                  chunkVerified = true;
                  break;
                }
              } catch {
                // Continue to attempt/reconnect if offline
              }
            }

            if (!navigator.onLine) {
              setUploadPhase('Reconnecting');
              await waitWhilePausedOrBackoff(3000);
              continue;
            }

            try {
              const formData = new FormData();
              // Append metadata BEFORE file payload so Multer/Express always reads fields cleanly
              formData.append('uploadId', uploadId);
              formData.append('chunkIndex', chunkIndex.toString());
              formData.append('totalChunks', totalChunks.toString());
              formData.append('fileName', uploadFile.name);
              formData.append('deferFinalize', 'true');
              formData.append('chunk', chunkBlob, `chunk_${chunkIndex}`);

              const chunkData = await sendChunkWithXhr(
                formData,
                {
                  Authorization: `Bearer ${token}`,
                  'x-upload-id': uploadId,
                  'x-chunk-index': chunkIndex.toString(),
                  'x-total-chunks': totalChunks.toString(),
                  'x-file-name': encodeURIComponent(uploadFile.name)
                },
                loaded => {
                  const pct = Math.min(90, Math.round(((verifiedBytes + loaded) / uploadFile.size) * 90));
                  setUploadProgress(pct);
                }
              );

              if (!chunkData?.success || chunkData.chunkReceived !== chunkIndex || chunkData.size !== chunkBlob.size) {
                throw new Error(`Chunk ${chunkIndex + 1} verification failed on server`);
              }

              verifiedSet.add(chunkIndex);
              verifiedBytes = calcVerifiedBytes(verifiedSet);
              const pct = Math.min(90, Math.round((verifiedBytes / uploadFile.size) * 90));
              setUploadChunkStats({ uploaded: verifiedSet.size, total: totalChunks });
              setUploadProgress(pct);
              setUploadPhase('Uploading');
              setUploadError('');
              saveLocalSession(Array.from(verifiedSet), pct);
              chunkVerified = true;
              retryAttempt = 0;
            } catch (err: any) {
              if (isCancelledRef.current || err?.message === 'UPLOAD_CANCELLED') {
                return;
              }
              if (isPausedRef.current || err?.message === 'UPLOAD_PAUSED') {
                setUploadPhase('Paused');
                continue;
              }
              // Only fail permanently on explicit 4xx validation/auth errors (except 408/429)
              if (err?.status && err.status >= 400 && err.status < 500 && err.status !== 408 && err.status !== 429) {
                throw err;
              }

              retryAttempt += 1;
              const backoffMs = Math.min(30000, 1000 * Math.pow(2, retryAttempt - 1));
              setUploadPhase('Reconnecting');
              setUploadError(`Connection interrupted on chunk ${chunkIndex + 1}/${totalChunks}. Retrying in ${Math.round(backoffMs / 1000)}s...`);
              await waitWhilePausedOrBackoff(backoffMs);
              if (isCancelledRef.current) return;

              setUploadPhase('Resuming');
              try {
                verifiedSet = await fetchServerVerifiedChunks();
                verifiedBytes = calcVerifiedBytes(verifiedSet);
                setUploadChunkStats({ uploaded: verifiedSet.size, total: totalChunks });
                if (verifiedSet.has(chunkIndex)) {
                  chunkVerified = true;
                  setUploadError('');
                  break;
                }
              } catch {
                // Will retry chunk upload
              }
            }
          }
        }

        if (isCancelledRef.current) return;

        // Finalize & verify assembled video on server with automatic reconnect retry
        setUploadPhase('Finalizing');
        setUploadProgress(92);
        setUploadError('');

        let finalizeResult: any = null;
        let finalizeRetries = 0;
        while (!finalizeResult) {
          if (isCancelledRef.current) return;
          try {
            const finRes = await fetch('/api/upload/finalize', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
              },
              body: JSON.stringify({
                uploadId,
                totalChunks,
                fileName: uploadFile.name,
                totalSize: uploadFile.size
              })
            });
            const finData = await finRes.json().catch(() => ({}));
            if (!finRes.ok) {
              const err: any = new Error(finData.error || 'Final verification failed');
              err.status = finRes.status;
              throw err;
            }
            if (!finData.verified || !finData.url || finData.size !== uploadFile.size) {
              throw new Error('Server could not verify final assembled video size');
            }
            finalizeResult = finData;
          } catch (err: any) {
            if (isCancelledRef.current) return;
            if (err?.status && err.status >= 400 && err.status < 500) {
              throw err;
            }
            finalizeRetries += 1;
            const backoffMs = Math.min(15000, 1000 * Math.pow(2, finalizeRetries - 1));
            setUploadPhase('Reconnecting');
            await waitWhilePausedOrBackoff(backoffMs);
            setUploadPhase('Finalizing');
          }
        }

        finalVideoUrl = finalizeResult.url;
      }

      if (isCancelledRef.current) return;

      setUploadPhase('Finalizing');
      setUploadProgress(96);

      const res = await fetch('/api/videos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          videoUrl: finalVideoUrl,
          caption: uploadCaption,
          musicTitle: uploadMusic
        })
      });

      const resData = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(resData.error || 'Failed to save video post');
      }

      localStorage.removeItem('vezlix_upload_session');
      activeUploadIdRef.current = null;
      setUploadPhase('Completed');
      setUploadProgress(100);
      setUploadFile(null);
      setUploadVideoUrl('');
      setUploadCaption('');
      setUploadChunkStats({ uploaded: 0, total: 0 });
      setActiveTab('home');
      setCurrentVideoIndex(0);
      await fetchVideos();
      if (feedContainerRef.current) {
        feedContainerRef.current.scrollTop = 0;
      }
      showToast('Video published to VEZLIX feed!');
    } catch (err: any) {
      if (!isCancelledRef.current) {
        setUploadPhase('Error');
        setUploadError(err.message || 'Upload error occurred');
      }
    } finally {
      activeXhrRef.current = null;
      setIsUploading(false);
      setIsUploadPaused(false);
    }
  };

  // Camera Recording Handlers
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setCameraStream(stream);
      if (cameraVideoRef.current) {
        cameraVideoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert('Camera access denied or unavailable.');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
  };

  const startRecording = () => {
    recordedChunksRef.current = [];
    if (!cameraStream) return;
    try {
      const recorder = new MediaRecorder(cameraStream, { mimeType: 'video/webm' });
      recorder.ondataavailable = e => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const file = new File([blob], 'recording.webm', { type: 'video/webm' });
        setUploadFile(file);
        stopCamera();
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (e) {
      console.error(e);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="relative w-full max-w-md mx-auto h-[100dvh] bg-black text-white font-sans overflow-hidden flex flex-col select-none border-x border-neutral-900 shadow-2xl">

      {/* Floating Toast Message */}
      {toastMessage && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-neutral-900/90 text-white text-xs font-semibold px-4 py-2 rounded-full border border-pink-500/50 shadow-xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
          {toastMessage}
        </div>
      )}

      {/* Persistent Background Upload Status Bar when browsing other tabs */}
      {isUploading && activeTab !== 'upload' && (
        <div
          onClick={() => setActiveTab('upload')}
          className="absolute top-14 left-3 right-3 z-40 bg-neutral-900/95 border border-pink-500/40 rounded-2xl p-2.5 shadow-xl backdrop-blur-md cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] mb-1.5">
            <span className="font-bold text-pink-400">
              {uploadPhase} {uploadChunkStats.total > 0 ? `(${uploadChunkStats.uploaded}/${uploadChunkStats.total})` : ''}
            </span>
            <span className="font-bold text-white">{uploadProgress}%</span>
          </div>
          <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-600 via-pink-500 to-orange-500 transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* FLOATING TOP APP BAR (Overlay on Video) */}
      <header className="absolute top-0 left-0 right-0 z-30 pt-safe px-4 py-3 flex items-center justify-between pointer-events-auto bg-gradient-to-b from-black/80 via-black/30 to-transparent">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 via-pink-500 to-orange-500 flex items-center justify-center shadow-lg shadow-pink-500/30">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-extrabold tracking-wider bg-gradient-to-r from-white via-pink-200 to-pink-500 bg-clip-text text-transparent">
            VEZLIX
          </span>
        </div>

        {activeTab === 'home' && (
          <div className="flex items-center gap-5 text-sm font-bold">
            <button
              onClick={() => setFeedType('following')}
              className={`transition-colors relative py-1 ${feedType === 'following' ? 'text-white' : 'text-neutral-400 hover:text-white'}`}
            >
              Following
              {feedType === 'following' && (
                <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-gradient-to-r from-pink-500 to-orange-500 rounded-full" />
              )}
            </button>
            <span className="text-neutral-600">|</span>
            <button
              onClick={() => setFeedType('forYou')}
              className={`transition-colors relative py-1 ${feedType === 'forYou' ? 'text-white' : 'text-neutral-400 hover:text-white'}`}
            >
              For You
              {feedType === 'forYou' && (
                <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-gradient-to-r from-pink-500 to-orange-500 rounded-full" />
              )}
            </button>
          </div>
        )}

        <div className="flex items-center gap-3">
          {activeTab === 'home' && (
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="p-2 rounded-full bg-black/40 backdrop-blur-md text-white border border-white/10 hover:bg-black/60 transition-colors"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          )}

          {currentUser ? (
            <button
              onClick={() => {
                setViewingUserId(currentUser.id);
                setActiveTab('profile');
              }}
              className="w-8 h-8 rounded-full overflow-hidden border border-pink-500/60"
            >
              <img src={currentUser.avatar} alt={currentUser.username} className="w-full h-full object-cover" />
            </button>
          ) : (
            <button
              onClick={() => setShowAuthModal(true)}
              className="px-3 py-1 rounded-full bg-gradient-to-r from-purple-600 to-pink-500 text-xs font-bold text-white shadow-md shadow-pink-500/20"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* MAIN VIEWPORT */}
      <main className="flex-1 relative w-full h-full overflow-hidden">

        {/* 1. HOME TAB: FULL-SCREEN TIKTOK-STYLE VIDEO FEED */}
        {activeTab === 'home' && (
          <div
            ref={feedContainerRef}
            className="w-full h-full overflow-y-scroll snap-y snap-mandatory scrollbar-none overscroll-none"
          >
            {videos.length === 0 ? (
              <div className="w-full h-[100dvh] flex flex-col items-center justify-center p-8 text-center text-neutral-400">
                <Flame className="w-12 h-12 text-pink-500 mb-3 animate-pulse" />
                <p className="text-lg font-semibold text-white">No videos yet</p>
                <p className="text-sm mt-1">Be the first creator to share a short video on VEZLIX!</p>
                <button
                  onClick={() => setActiveTab('upload')}
                  className="mt-4 px-6 py-2.5 rounded-full bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold text-sm shadow-lg shadow-pink-500/30"
                >
                  Upload Video
                </button>
              </div>
            ) : (
              videos.map((video, idx) => (
                <div
                  key={video.id}
                  className="relative w-full h-[100dvh] snap-start snap-always shrink-0 overflow-hidden flex items-center justify-center bg-black"
                  onClick={e => handleVideoTouchOrClick(e, video)}
                >
                  {/* Real HTML5 Video Player */}
                  <video
                    ref={el => {
                      videoRefs.current[video.id] = el;
                    }}
                    src={video.videoUrl}
                    poster={video.thumbnailUrl}
                    className="w-full h-full object-cover"
                    autoPlay={idx === currentVideoIndex}
                    loop
                    playsInline
                    muted={isMuted}
                    preload="auto"
                    onTimeUpdate={idx === currentVideoIndex ? handleTimeUpdate : undefined}
                    onLoadStart={() => setVideoLoading(prev => ({ ...prev, [video.id]: true }))}
                    onCanPlay={() => setVideoLoading(prev => ({ ...prev, [video.id]: false }))}
                    onError={() => {
                      setVideoError(prev => ({ ...prev, [video.id]: true }));
                      setVideoLoading(prev => ({ ...prev, [video.id]: false }));
                    }}
                  />

                  {/* Gradient Scrim for readable text & icons */}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80 pointer-events-none" />

                  {/* Play/Pause Pulse Icon Overlay */}
                  {showPlayPauseIcon && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                      <div className="p-4 rounded-full bg-black/60 backdrop-blur-md text-white animate-in zoom-in-50 fade-in duration-200">
                        {showPlayPauseIcon === 'pause' ? <Pause className="w-12 h-12" /> : <Play className="w-12 h-12 fill-white" />}
                      </div>
                    </div>
                  )}

                  {/* Double Tap Floating Heart Animations */}
                  {floatingHearts.map(h => (
                    <div
                      key={h.id}
                      style={{ left: h.x, top: h.y }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-30 animate-heart-burst"
                    >
                      <Heart className="w-20 h-20 fill-pink-500 text-pink-500 drop-shadow-[0_0_25px_rgba(236,72,153,0.9)]" />
                    </div>
                  ))}

                  {/* Loading Spinner */}
                  {videoLoading[video.id] && !videoError[video.id] && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 z-10 pointer-events-none">
                      <div className="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}

                  {/* Error & Retry Fallback */}
                  {videoError[video.id] && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-20 p-6 text-center">
                      <AlertCircle className="w-12 h-12 text-pink-500 mb-3" />
                      <p className="text-white font-bold text-base mb-1">Video Failed to Load</p>
                      <p className="text-neutral-400 text-xs mb-4">Network error or stream unavailable.</p>
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          setVideoError(prev => ({ ...prev, [video.id]: false }));
                          setVideoLoading(prev => ({ ...prev, [video.id]: true }));
                          const el = videoRefs.current[video.id];
                          if (el) {
                            el.src = 'https://www.w3schools.com/html/mov_bbb.mp4';
                            el.load();
                            el.play().catch(() => {});
                          }
                        }}
                        className="px-6 py-2.5 rounded-full bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold text-xs shadow-lg shadow-pink-500/30 flex items-center gap-2"
                      >
                        <RefreshCw className="w-4 h-4" /> Retry Video
                      </button>
                    </div>
                  )}

                  {/* RIGHT ACTION SIDEBAR */}
                  <div className="absolute right-3 bottom-24 flex flex-col items-center gap-4 z-20">
                    {/* Creator Avatar & Follow Button */}
                    <div className="relative mb-2">
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          setViewingUserId(video.user.id);
                          setActiveTab('profile');
                        }}
                        className="w-12 h-12 rounded-full border-2 border-white overflow-hidden shadow-xl"
                      >
                        <img src={video.user.avatar} alt={video.user.username} className="w-full h-full object-cover" />
                      </button>
                      {video.userId !== currentUser?.id && !video.user.isFollowing && (
                        <button
                          onClick={e => handleFollow(video.userId, e)}
                          className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-pink-500 text-white flex items-center justify-center text-xs font-bold shadow-md hover:bg-pink-600 transition-colors"
                        >
                          +
                        </button>
                      )}
                    </div>

                    {/* Like Button */}
                    <button
                      onClick={e => handleLike(video.id, e)}
                      className="flex flex-col items-center group min-h-[44px] min-w-[44px]"
                    >
                      <div className={`p-3 rounded-full bg-black/40 backdrop-blur-md transition-transform group-active:scale-125 ${video.isLiked ? 'text-pink-500' : 'text-white'}`}>
                        <Heart className={`w-7 h-7 ${video.isLiked ? 'fill-pink-500 text-pink-500' : ''}`} />
                      </div>
                      <span className="text-xs font-bold mt-1 text-white drop-shadow">
                        {video.likesCount}
                      </span>
                    </button>

                    {/* Comments Button */}
                    <button
                      onClick={e => openComments(video, e)}
                      className="flex flex-col items-center group min-h-[44px] min-w-[44px]"
                    >
                      <div className="p-3 rounded-full bg-black/40 backdrop-blur-md text-white transition-transform group-active:scale-125">
                        <MessageCircle className="w-7 h-7" />
                      </div>
                      <span className="text-xs font-bold mt-1 text-white drop-shadow">
                        {video.commentsCount}
                      </span>
                    </button>

                    {/* Bookmark / Favorite Button */}
                    <button
                      onClick={e => handleFavorite(video.id, e)}
                      className="flex flex-col items-center group min-h-[44px] min-w-[44px]"
                    >
                      <div className={`p-3 rounded-full bg-black/40 backdrop-blur-md transition-transform group-active:scale-125 ${video.isFavorited ? 'text-yellow-400' : 'text-white'}`}>
                        <Bookmark className={`w-7 h-7 ${video.isFavorited ? 'fill-yellow-400 text-yellow-400' : ''}`} />
                      </div>
                      <span className="text-xs font-bold mt-1 text-white drop-shadow">
                        Save
                      </span>
                    </button>

                    {/* Share Button (Native Web Share / Copy) */}
                    <button
                      onClick={e => handleShare(video, e)}
                      className="flex flex-col items-center group min-h-[44px] min-w-[44px]"
                    >
                      <div className="p-3 rounded-full bg-black/40 backdrop-blur-md text-white transition-transform group-active:scale-125">
                        <Share2 className="w-7 h-7" />
                      </div>
                      <span className="text-xs font-bold mt-1 text-white drop-shadow">
                        {video.sharesCount}
                      </span>
                    </button>

                    {/* Rotating Vinyl Music Disc */}
                    <div className="w-10 h-10 rounded-full bg-neutral-900 border-2 border-neutral-700 p-1 flex items-center justify-center animate-spin shadow-xl pointer-events-none mt-2">
                      <div className="w-4 h-4 rounded-full bg-gradient-to-tr from-purple-600 via-pink-500 to-orange-500 flex items-center justify-center">
                        <Music className="w-2.5 h-2.5 text-white" />
                      </div>
                    </div>
                  </div>

                  {/* BOTTOM VIDEO INFO OVERLAY */}
                  <div className="absolute left-4 bottom-20 right-20 z-20 pointer-events-auto">
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        setViewingUserId(video.user.id);
                        setActiveTab('profile');
                      }}
                      className="flex items-center gap-2 mb-2 group text-left"
                    >
                      <span className="font-extrabold text-base text-white group-hover:text-pink-400 transition-colors drop-shadow">
                        @{video.user.username}
                      </span>
                      {video.user.verified && (
                        <span className="bg-blue-500 text-white rounded-full p-0.5">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                      {video.isDemo && (
                        <span className="bg-neutral-800/80 text-neutral-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-neutral-700 ml-1">
                          DEMO SAMPLE
                        </span>
                      )}
                    </button>

                    <p className="text-sm text-neutral-100 line-clamp-2 leading-snug mb-3 drop-shadow">
                      {video.caption}
                    </p>

                    <div className="flex items-center gap-2 text-xs text-neutral-300 bg-black/40 backdrop-blur-md py-1 px-3 rounded-full w-fit border border-white/10">
                      <Music className="w-3.5 h-3.5 animate-spin text-pink-400" />
                      <span className="truncate max-w-[200px]">{video.musicTitle}</span>
                    </div>
                  </div>

                  {/* Real-time Video Progress Bar */}
                  {idx === currentVideoIndex && (
                    <div className="absolute bottom-16 left-0 right-0 h-1 bg-white/20 z-30 pointer-events-none">
                      <div
                        className="h-full bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 transition-all duration-100"
                        style={{ width: `${videoProgress}%` }}
                      />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* 2. EXPLORE VIEW */}
        {activeTab === 'explore' && (
          <div className="w-full h-full p-4 pt-16 pb-20 bg-neutral-950 overflow-y-auto">
            {/* Search Input */}
            <div className="relative mb-5">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
              <input
                type="text"
                placeholder="Search creators, hashtags, sounds..."
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  fetchExploreData(e.target.value);
                }}
                className="w-full bg-neutral-900 border border-neutral-800 rounded-2xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-pink-500 transition-colors shadow-inner"
              />
            </div>

            {/* Trending Hashtags */}
            <div className="mb-6">
              <h3 className="text-xs font-bold text-neutral-400 mb-3 uppercase tracking-wider">Trending Hashtags</h3>
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                {exploreData.trendingTags?.map(tag => (
                  <button
                    key={tag}
                    onClick={() => {
                      setSearchQuery('#' + tag);
                      fetchExploreData('#' + tag);
                    }}
                    className="px-4 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-xs font-semibold text-pink-400 hover:bg-neutral-800 transition-colors whitespace-nowrap flex items-center gap-1.5"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    #{tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Popular Creators */}
            <div className="mb-6">
              <h3 className="text-xs font-bold text-neutral-400 mb-3 uppercase tracking-wider">Popular Creators</h3>
              <div className="grid grid-cols-2 gap-3">
                {exploreData.users?.map(u => (
                  <div
                    key={u.id}
                    onClick={() => {
                      setViewingUserId(u.id);
                      setActiveTab('profile');
                    }}
                    className="p-3 rounded-2xl bg-neutral-900/60 border border-neutral-800 flex items-center gap-3 cursor-pointer hover:border-pink-500/50 transition-all"
                  >
                    <img src={u.avatar} alt={u.username} className="w-10 h-10 rounded-full object-cover" />
                    <div className="overflow-hidden flex-1">
                      <p className="text-sm font-bold truncate text-white">@{u.username}</p>
                      <p className="text-xs text-neutral-400 truncate">{(u.followersCount / 1000).toFixed(1)}k followers</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Trending Videos 3-Column Grid */}
            <div>
              <h3 className="text-xs font-bold text-neutral-400 mb-3 uppercase tracking-wider">Discover Videos</h3>
              <div className="grid grid-cols-3 gap-1">
                {exploreData.videos?.map(v => (
                  <div
                    key={v.id}
                    onClick={() => {
                      setActiveTab('home');
                      const index = videos.findIndex(vid => vid.id === v.id);
                      if (index >= 0) {
                        setCurrentVideoIndex(index);
                        setTimeout(() => {
                          if (feedContainerRef.current) {
                            feedContainerRef.current.scrollTop = index * feedContainerRef.current.clientHeight;
                          }
                        }, 50);
                      }
                    }}
                    className="relative aspect-[3/4] bg-neutral-900 overflow-hidden cursor-pointer group rounded"
                  >
                    <img src={v.thumbnailUrl} alt={v.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-90 flex items-end p-2">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-white">
                        <Heart className="w-3 h-3 fill-white text-white" />
                        <span>{v.likesCount}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 3. UPLOAD VIEW */}
        {activeTab === 'upload' && (
          <div className="w-full h-full p-4 pt-16 pb-20 bg-neutral-950 overflow-y-auto">
            <div className="max-w-md mx-auto bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-2xl">
              <h2 className="text-xl font-extrabold mb-4 bg-gradient-to-r from-purple-400 via-pink-500 to-orange-400 bg-clip-text text-transparent">
                Create & Upload Short
              </h2>

              <form onSubmit={handleUploadSubmit} className="space-y-4">
                {/* File picker */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-400 mb-2">Select Video from Gallery</label>
                  <input
                    type="file"
                    accept="video/*"
                    disabled={isUploading}
                    onChange={e => {
                      const file = e.target.files?.[0] || null;
                      setUploadFile(file);
                      setUploadError('');
                      setUploadProgress(0);
                      setUploadPhase('Idle');
                      setUploadChunkStats({ uploaded: 0, total: 0 });
                    }}
                    className="w-full text-sm text-neutral-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-gradient-to-r file:from-purple-600 file:to-pink-500 file:text-white hover:file:opacity-90 cursor-pointer disabled:opacity-50"
                  />
                </div>

                {/* Video Preview if selected */}
                {uploadFile && uploadPreviewUrl && (
                  <div className="relative rounded-2xl overflow-hidden bg-black aspect-[9/16] max-h-64 mx-auto border border-neutral-800 shadow-xl">
                    <video
                      src={uploadPreviewUrl}
                      controls
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Camera recording trigger */}
                <div className="border border-dashed border-neutral-700 rounded-2xl p-4 text-center bg-black/30">
                  {!cameraStream ? (
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={startCamera}
                      className="px-4 py-2.5 rounded-xl bg-neutral-800 text-xs font-bold text-white hover:bg-neutral-700 transition-colors inline-flex items-center gap-2 disabled:opacity-50"
                    >
                      <Camera className="w-4 h-4 text-pink-400" />
                      Record with Phone Camera
                    </button>
                  ) : (
                    <div className="space-y-3">
                      <video ref={cameraVideoRef} autoPlay playsInline muted className="w-full h-48 object-cover rounded-xl bg-black" />
                      <div className="flex justify-center gap-3">
                        {!isRecording ? (
                          <button
                            type="button"
                            onClick={startRecording}
                            className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold animate-pulse"
                          >
                            Start Recording
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={stopRecording}
                            className="px-4 py-2 rounded-xl bg-neutral-700 text-white text-xs font-bold"
                          >
                            Stop Recording
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="px-4 py-2 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Upload Error Banner */}
                {uploadError && (
                  <div className="p-3 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {/* Real-time Upload Progress & Resumable Status */}
                {(isUploading || uploadPhase === 'Completed' || uploadPhase === 'Cancelled') && (
                  <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                            uploadPhase === 'Completed'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : uploadPhase === 'Paused'
                              ? 'bg-amber-500/20 text-amber-400'
                              : uploadPhase === 'Reconnecting'
                              ? 'bg-orange-500/20 text-orange-400 animate-pulse'
                              : uploadPhase === 'Cancelled'
                              ? 'bg-neutral-800 text-neutral-400'
                              : 'bg-pink-500/20 text-pink-400'
                          }`}
                        >
                          {uploadPhase}
                        </span>
                        {uploadChunkStats.total > 0 && (
                          <span className="text-neutral-400">
                            Chunk {uploadChunkStats.uploaded}/{uploadChunkStats.total}
                          </span>
                        )}
                      </div>
                      <span className="font-bold text-white">{uploadProgress}%</span>
                    </div>

                    <div className="w-full h-2 bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          uploadPhase === 'Paused'
                            ? 'bg-amber-500'
                            : uploadPhase === 'Reconnecting'
                            ? 'bg-orange-500'
                            : uploadPhase === 'Completed'
                            ? 'bg-emerald-500'
                            : 'bg-gradient-to-r from-purple-600 via-pink-500 to-orange-500'
                        }`}
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>

                    {isUploading && (
                      <div className="flex gap-2 pt-1">
                        {uploadPhase !== 'Finalizing' && (
                          <button
                            type="button"
                            onClick={togglePauseUpload}
                            className="flex-1 py-2 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
                          >
                            {isUploadPaused ? (
                              <>
                                <Play className="w-3.5 h-3.5" /> Resume
                              </>
                            ) : (
                              <>
                                <Pause className="w-3.5 h-3.5" /> Pause
                              </>
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={cancelActiveUpload}
                          className="flex-1 py-2 px-3 rounded-xl bg-red-950/60 hover:bg-red-900/60 border border-red-800/60 text-xs font-bold text-red-300 flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" /> Cancel Upload
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Caption Input */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-400 mb-1">Caption & Hashtags</label>
                  <textarea
                    rows={3}
                    placeholder="Describe your video with hashtags (e.g. #vezlix #dance)..."
                    value={uploadCaption}
                    onChange={e => setUploadCaption(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-pink-500"
                  />
                </div>

                {/* Music Info */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-400 mb-1">Sound / Music Title</label>
                  <input
                    type="text"
                    value={uploadMusic}
                    onChange={e => setUploadMusic(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-pink-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isUploading}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-500 to-orange-500 text-white font-extrabold text-sm shadow-lg shadow-pink-500/30 hover:opacity-95 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isUploading ? (
                    <>
                      {uploadPhase} ({uploadProgress}%)...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" /> Publish to Feed
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* 4. INBOX VIEW */}
        {activeTab === 'inbox' && (
          <div className="w-full h-full p-4 pt-16 pb-20 bg-neutral-950 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Notifications</h2>
              <button
                onClick={async () => {
                  await fetch('/api/notifications/read-all', {
                    method: 'PUT',
                    headers: { Authorization: `Bearer ${token}` }
                  });
                  fetchNotifications();
                  showToast('All notifications marked as read');
                }}
                className="text-xs font-semibold text-pink-400 hover:underline"
              >
                Mark all read
              </button>
            </div>

            <div className="space-y-3">
              {notifications.length === 0 ? (
                <div className="text-center py-16 text-neutral-500">
                  <Bell className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No new notifications</p>
                </div>
              ) : (
                notifications.map(n => (
                  <div
                    key={n.id}
                    className={`p-3 rounded-2xl border flex items-center gap-3 transition-colors ${n.read ? 'bg-neutral-900/40 border-neutral-800/50' : 'bg-neutral-900 border-pink-500/40'}`}
                  >
                    <img src={n.actor.avatar} alt={n.actor.username} className="w-11 h-11 rounded-full object-cover flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-neutral-100 truncate">
                        <span className="font-bold text-white">@{n.actor.username}</span> {n.text}
                      </p>
                      <span className="text-[10px] text-neutral-500">{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 5. PROFILE VIEW */}
        {activeTab === 'profile' && profileUser && (
          <div className="w-full h-full p-4 pt-16 pb-20 bg-neutral-950 overflow-y-auto">
            {/* Header info */}
            <div className="flex flex-col items-center text-center pb-5 border-b border-neutral-800">
              <div className="relative mb-3">
                <img src={profileUser.avatar} alt={profileUser.username} className="w-24 h-24 rounded-full object-cover border-2 border-pink-500 shadow-xl" />
                {profileUser.verified && (
                  <div className="absolute bottom-0 right-0 bg-blue-500 text-white rounded-full p-1 shadow">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
              <h2 className="text-xl font-bold flex items-center gap-1">{profileUser.name}</h2>
              <p className="text-xs text-neutral-400 mb-2">@{profileUser.username}</p>
              <p className="text-sm text-neutral-300 max-w-xs mb-4">{profileUser.bio}</p>

              {/* Counts */}
              <div className="flex items-center gap-6 mb-4">
                <div className="text-center">
                  <p className="text-lg font-bold text-white">{profileUser.followingCount}</p>
                  <p className="text-xs text-neutral-400">Following</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-white">{profileUser.followersCount}</p>
                  <p className="text-xs text-neutral-400">Followers</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-white">
                    {profileVideos.reduce((acc, v) => acc + v.likesCount, 0)}
                  </p>
                  <p className="text-xs text-neutral-400">Likes</p>
                </div>
              </div>

              {/* Action Buttons */}
              {currentUser?.id === profileUser.id ? (
                <div className="flex gap-2 w-full max-w-xs">
                  <button
                    onClick={() => setShowProfileEdit(true)}
                    className="flex-1 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs font-bold text-white hover:bg-neutral-800 transition-colors"
                  >
                    Edit Profile
                  </button>
                  <button
                    onClick={() => setShowSettings(true)}
                    className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-white hover:bg-neutral-800 transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => handleFollow(profileUser.id)}
                  className={`px-8 py-2.5 rounded-xl text-xs font-bold transition-all ${profileUser.isFollowing ? 'bg-neutral-900 border border-neutral-700 text-white' : 'bg-gradient-to-r from-purple-600 to-pink-500 text-white shadow-lg shadow-pink-500/30'}`}
                >
                  {profileUser.isFollowing ? 'Following' : 'Follow'}
                </button>
              )}
            </div>

            {/* Profile Tabs: Uploaded Videos / Favorites */}
            <div className="flex border-b border-neutral-800 mt-2">
              <button
                onClick={() => setProfileTab('videos')}
                className={`flex-1 py-3 text-xs font-bold transition-colors border-b-2 ${profileTab === 'videos' ? 'border-pink-500 text-white' : 'border-transparent text-neutral-400'}`}
              >
                Videos ({profileVideos.length})
              </button>
              <button
                onClick={() => setProfileTab('favorites')}
                className={`flex-1 py-3 text-xs font-bold transition-colors border-b-2 ${profileTab === 'favorites' ? 'border-pink-500 text-white' : 'border-transparent text-neutral-400'}`}
              >
                Favorites ({favoriteVideos.length})
              </button>
            </div>

            {/* Videos Grid */}
            <div className="mt-3">
              {profileTab === 'videos' ? (
                profileVideos.length === 0 ? (
                  <p className="text-center text-neutral-500 text-xs py-10">No videos uploaded yet</p>
                ) : (
                  <div className="grid grid-cols-3 gap-1">
                    {profileVideos.map(v => (
                      <div
                        key={v.id}
                        onClick={async () => {
                          setActiveTab('home');
                          const res = await fetch(`/api/videos?feed=forYou`, {
                            headers: { Authorization: `Bearer ${token}` }
                          });
                          if (res.ok) {
                            const data = await res.json();
                            setVideos(data);
                            const index = data.findIndex((vid: Video) => vid.id === v.id);
                            if (index >= 0) {
                              setCurrentVideoIndex(index);
                              setTimeout(() => {
                                if (feedContainerRef.current) {
                                  feedContainerRef.current.scrollTop = index * feedContainerRef.current.clientHeight;
                                }
                              }, 100);
                            }
                          }
                        }}
                        className="relative aspect-[3/4] bg-neutral-900 overflow-hidden group cursor-pointer rounded"
                      >
                        <img src={v.thumbnailUrl} alt={v.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-1.5">
                          <div className="flex items-center gap-1 text-[10px] font-semibold text-white">
                            <Heart className="w-3 h-3 fill-white text-white" />
                            <span>{v.likesCount}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                favoriteVideos.length === 0 ? (
                  <p className="text-center text-neutral-500 text-xs py-10">No favorited videos</p>
                ) : (
                  <div className="grid grid-cols-3 gap-1">
                    {favoriteVideos.map(v => (
                      <div
                        key={v.id}
                        onClick={async () => {
                          setActiveTab('home');
                          const res = await fetch(`/api/videos?feed=forYou`, {
                            headers: { Authorization: `Bearer ${token}` }
                          });
                          if (res.ok) {
                            const data = await res.json();
                            setVideos(data);
                            const index = data.findIndex((vid: Video) => vid.id === v.id);
                            if (index >= 0) {
                              setCurrentVideoIndex(index);
                              setTimeout(() => {
                                if (feedContainerRef.current) {
                                  feedContainerRef.current.scrollTop = index * feedContainerRef.current.clientHeight;
                                }
                              }, 100);
                            }
                          }
                        }}
                        className="relative aspect-[3/4] bg-neutral-900 overflow-hidden group cursor-pointer rounded"
                      >
                        <img src={v.thumbnailUrl} alt={v.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-1.5">
                          <div className="flex items-center gap-1 text-[10px] font-semibold text-white">
                            <Bookmark className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                            <span>{v.likesCount}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </main>

      {/* FLOATING TIKTOK-STYLE BOTTOM NAVIGATION BAR */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-black/80 backdrop-blur-md border-t border-white/10 px-4 py-2 z-40 flex items-center justify-between pb-safe">
        <button
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center flex-1 py-1 transition-colors ${activeTab === 'home' ? 'text-white font-extrabold' : 'text-neutral-400 hover:text-white'}`}
        >
          <Home className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] font-medium">Home</span>
        </button>

        <button
          onClick={() => setActiveTab('explore')}
          className={`flex flex-col items-center flex-1 py-1 transition-colors ${activeTab === 'explore' ? 'text-white font-extrabold' : 'text-neutral-400 hover:text-white'}`}
        >
          <Compass className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] font-medium">Explore</span>
        </button>

        {/* Upload + Button with Neon Border */}
        <button
          onClick={() => {
            if (!currentUser) {
              setShowAuthModal(true);
            } else {
              setActiveTab('upload');
            }
          }}
          className="flex flex-col items-center flex-1 py-1"
        >
          <div className="w-11 h-8 rounded-xl bg-gradient-to-r from-purple-600 via-pink-500 to-orange-500 flex items-center justify-center text-white shadow-lg shadow-pink-500/30 hover:scale-105 transition-transform">
            <PlusSquare className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-medium text-neutral-400 mt-0.5">Upload</span>
        </button>

        <button
          onClick={() => {
            if (!currentUser) {
              setShowAuthModal(true);
            } else {
              setActiveTab('inbox');
            }
          }}
          className={`flex flex-col items-center flex-1 py-1 transition-colors relative ${activeTab === 'inbox' ? 'text-white font-extrabold' : 'text-neutral-400 hover:text-white'}`}
        >
          <Bell className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] font-medium">Inbox</span>
        </button>

        <button
          onClick={() => {
            if (!currentUser) {
              setShowAuthModal(true);
            } else {
              setViewingUserId(currentUser.id);
              setActiveTab('profile');
            }
          }}
          className={`flex flex-col items-center flex-1 py-1 transition-colors ${activeTab === 'profile' ? 'text-white font-extrabold' : 'text-neutral-400 hover:text-white'}`}
        >
          <UserIcon className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] font-medium">Profile</span>
        </button>
      </nav>

      {/* COMMENTS BOTTOM DRAWER */}
      {showCommentsModal && selectedVideoForComments && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex flex-col justify-end max-w-md mx-auto">
          <div className="bg-neutral-900 rounded-t-3xl max-h-[70vh] flex flex-col border-t border-neutral-800 shadow-2xl animate-in slide-in-from-bottom duration-300">
            <div className="p-4 border-b border-neutral-800 flex items-center justify-between">
              <h3 className="text-sm font-bold">{selectedVideoForComments.commentsCount} Comments</h3>
              <button onClick={() => setShowCommentsModal(false)} className="text-neutral-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {comments.length === 0 ? (
                <p className="text-center text-neutral-500 py-8 text-sm">No comments yet. Be the first to comment!</p>
              ) : (
                comments.map(c => (
                  <div key={c.id} className="flex gap-3">
                    <img src={c.user.avatar} alt={c.user.username} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-xs font-bold text-neutral-400">@{c.user.username}</p>
                      <p className="text-sm text-neutral-100">{c.text}</p>
                      <span className="text-[10px] text-neutral-500">{new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-3 border-t border-neutral-800 flex gap-2 bg-neutral-900">
              <input
                type="text"
                placeholder="Add a comment..."
                value={newCommentText}
                onChange={e => setNewCommentText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') postComment();
                }}
                className="flex-1 bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-pink-500"
              />
              <button
                onClick={postComment}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold text-sm shadow-md hover:opacity-90 transition-opacity"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AUTH MODAL */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl relative">
            <button onClick={() => setShowAuthModal(false)} className="absolute top-4 right-4 text-neutral-400 hover:text-white">✕</button>

            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-500 to-orange-500 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-pink-500/30">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-xl font-extrabold">Welcome to VEZLIX</h2>
              <p className="text-xs text-neutral-400 mt-1">Short videos, endless inspiration</p>
            </div>

            <div className="flex gap-2 mb-4 bg-neutral-950 p-1 rounded-xl">
              <button
                onClick={() => setAuthMode('login')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${authMode === 'login' ? 'bg-neutral-900 text-white shadow' : 'text-neutral-400'}`}
              >
                Sign In
              </button>
              <button
                onClick={() => setAuthMode('register')}
                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${authMode === 'register' ? 'bg-neutral-900 text-white shadow' : 'text-neutral-400'}`}
              >
                Register
              </button>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLoginOrRegister} className="space-y-3">
              {authMode === 'register' && (
                <>
                  <input
                    type="text"
                    placeholder="Username"
                    value={usernameInput}
                    onChange={e => setUsernameInput(e.target.value)}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-pink-500"
                  />
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-pink-500"
                  />
                </>
              )}
              <input
                type="email"
                placeholder="Email Address"
                value={emailInput}
                onChange={e => setEmailInput(e.target.value)}
                required
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-pink-500"
              />
              <input
                type="password"
                placeholder="Password"
                value={passwordInput}
                onChange={e => setPasswordInput(e.target.value)}
                required
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-pink-500"
              />

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 via-pink-500 to-orange-500 text-white font-bold text-sm shadow-lg shadow-pink-500/30 hover:opacity-95 transition-opacity"
              >
                {authMode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="mt-4 text-center">
              <p className="text-[11px] text-neutral-500">
                Quick Demo: alex@vezlix.com / password123
              </p>
            </div>
          </div>
        </div>
      )}

      {/* EDIT PROFILE MODAL */}
      {showProfileEdit && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl relative">
            <button onClick={() => setShowProfileEdit(false)} className="absolute top-4 right-4 text-neutral-400 hover:text-white">✕</button>
            <h2 className="text-lg font-bold mb-4">Edit Profile</h2>
            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-400 mb-1">Display Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-pink-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-400 mb-1">Avatar Image URL</label>
                <input
                  type="text"
                  value={editAvatar}
                  onChange={e => setEditAvatar(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-pink-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-400 mb-1">Bio</label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={e => setEditBio(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-pink-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 text-white font-bold text-sm shadow-md"
              >
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl relative">
            <button onClick={() => setShowSettings(false)} className="absolute top-4 right-4 text-neutral-400 hover:text-white">✕</button>
            <h2 className="text-lg font-bold mb-4">Settings</h2>
            <div className="space-y-3">
              <button
                onClick={() => {
                  localStorage.removeItem('vezlix_token');
                  setCurrentUser(null);
                  setShowSettings(false);
                  setActiveTab('home');
                  showToast('Signed out');
                }}
                className="w-full py-3 px-4 rounded-xl bg-red-950/40 border border-red-900/50 text-red-400 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-900/40 transition-colors"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
