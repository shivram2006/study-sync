import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock,
  Upload,
  Image as ImageIcon,
  Video as VideoIcon,
  Trash2,
  Download,
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  Play,
  FolderLock,
  Loader2,
  Plus
} from 'lucide-react';
import { vaultService } from '../services/vaultService';

const formatFileSize = (bytes = 0) => {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(new Date(dateStr));
};

export const MediaVaultPage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all | image | video
  const [searchQuery, setSearchQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    loadVaultItems();
  }, []);

  const loadVaultItems = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await vaultService.getItems();
      setItems(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load vault media.');
    } finally {
      setLoading(false);
    }
  };

  const handleLockVault = () => {
    sessionStorage.removeItem('zenith_vault_unlocked');
    navigate('/', { replace: true });
  };

  const handleFilesSelected = async (fileList) => {
    const selected = Array.from(fileList || []).filter(
      (f) => f.type.startsWith('image/') || f.type.startsWith('video/')
    );

    if (selected.length === 0) {
      setError('Please select valid photo or video files.');
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(0);
      setError('');
      const uploaded = await vaultService.uploadItems(selected, '', setUploadProgress);
      setItems((prev) => [...uploaded, ...prev]);
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed. Max 50 MB per file.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDelete = async (id, e) => {
    e?.stopPropagation();
    try {
      setDeletingId(id);
      await vaultService.deleteItem(id);
      setItems((prev) => prev.filter((item) => item._id !== id));
      if (selectedIndex !== null) {
        setSelectedIndex(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete item.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const counts = useMemo(() => {
    const photos = items.filter((i) => i.fileType === 'image').length;
    const videos = items.filter((i) => i.fileType === 'video').length;
    return { all: items.length, image: photos, video: videos };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesType = filter === 'all' || item.fileType === filter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (item.title || '').toLowerCase().includes(q) ||
        (item.fileName || '').toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [items, filter, searchQuery]);

  const activeItem = selectedIndex !== null ? filteredItems[selectedIndex] : null;

  const handlePrev = (e) => {
    e.stopPropagation();
    if (selectedIndex > 0) setSelectedIndex(selectedIndex - 1);
  };

  const handleNext = (e) => {
    e.stopPropagation();
    if (selectedIndex < filteredItems.length - 1) setSelectedIndex(selectedIndex + 1);
  };

  return (
    <div
      className="min-h-screen bg-[#FAF8F5] text-stone-800 flex flex-col"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Hidden multi-file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        className="hidden"
        onChange={(e) => handleFilesSelected(e.target.files)}
      />

      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-stone-200/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <FolderLock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-stone-900">
                Media Vault
              </h1>
              <p className="text-xs text-stone-500">
                {counts.image} {counts.image === 1 ? 'photo' : 'photos'} &bull; {counts.video}{' '}
                {counts.video === 1 ? 'video' : 'videos'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>{uploading ? `${uploadProgress}%` : 'Add Media'}</span>
            </button>

            <button
              onClick={handleLockVault}
              title="Lock Vault & Return to Tasks"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-stone-100 border border-stone-200 text-stone-700 text-sm font-medium transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </div>
      </header>

      {/* Drag Overlay */}
      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-indigo-950/40 backdrop-blur-sm flex items-center justify-center p-6 pointer-events-none"
          >
            <div className="bg-white rounded-3xl p-8 border-2 border-dashed border-indigo-400 shadow-2xl text-center max-w-sm">
              <Upload className="w-12 h-12 text-indigo-500 mx-auto mb-3" />
              <p className="text-lg font-semibold text-stone-900">Drop photos & videos</p>
              <p className="text-sm text-stone-500 mt-1">
                Release to store them safely in your vault
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Error Banner */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError('')} className="text-rose-500 hover:text-rose-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Upload Progress Bar */}
        {uploading && (
          <div className="bg-white border border-stone-200/80 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-stone-600 mb-2">
              <span>Uploading to vault...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Filter Tabs & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex p-1 bg-stone-200/60 rounded-xl self-start">
            {[
              { id: 'all', label: `All (${counts.all})` },
              { id: 'image', label: `Photos (${counts.image})` },
              { id: 'video', label: `Videos (${counts.video})` }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search photos or videos..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-stone-200/80 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
            />
          </div>
        </div>

        {/* Content Grid / States */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-stone-400">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mb-3" />
            <p className="text-sm">Opening your vault...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-stone-300/80 hover:border-indigo-400 bg-white/60 hover:bg-white rounded-3xl p-12 text-center transition-all cursor-pointer"
          >
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto mb-4">
              <Upload className="w-7 h-7" />
            </div>
            <h2 className="text-base font-semibold text-stone-800">
              {items.length === 0 ? 'Your vault is empty' : 'No matching media'}
            </h2>
            <p className="text-sm text-stone-500 mt-1 max-w-sm mx-auto">
              {items.length === 0
                ? 'Click here or drag and drop photos and videos to store them privately.'
                : 'Try changing your filter or search term.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
            {filteredItems.map((item, idx) => (
              <motion.div
                key={item._id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={() => setSelectedIndex(idx)}
                className="group relative aspect-square rounded-2xl overflow-hidden bg-stone-200 border border-stone-200/80 shadow-sm cursor-pointer"
              >
                {item.fileType === 'video' ? (
                  <>
                    <video
                      src={item.fileUrl}
                      className="w-full h-full object-cover"
                      muted
                      playsInline
                      preload="metadata"
                    />
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                      <div className="w-11 h-11 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-stone-900 shadow-lg group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </div>
                    </div>
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-medium backdrop-blur-sm">
                      <VideoIcon className="w-3 h-3" />
                      VIDEO
                    </span>
                  </>
                ) : (
                  <>
                    <img
                      src={item.fileUrl}
                      alt={item.title || item.fileName}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/45 text-white text-[10px] font-medium backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity">
                      <ImageIcon className="w-3 h-3" />
                      PHOTO
                    </span>
                  </>
                )}

                {/* Hover Action Buttons */}
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <a
                    href={item.fileUrl}
                    download={item.fileName}
                    onClick={(e) => e.stopPropagation()}
                    className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white backdrop-blur-sm transition-colors"
                    title="Download"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                  <button
                    onClick={(e) => handleDelete(item._id, e)}
                    disabled={deletingId === item._id}
                    className="p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white backdrop-blur-sm transition-colors cursor-pointer"
                    title="Delete"
                  >
                    {deletingId === item._id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {/* Bottom Caption */}
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/70 via-black/30 to-transparent text-white">
                  <p className="text-xs font-medium truncate">{item.title || item.fileName}</p>
                  <p className="text-[10px] text-white/75">{formatFileSize(item.fileSize)}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      {/* Lightbox Viewer Modal */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedIndex(null)}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col"
          >
            {/* Top Bar */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-between px-4 sm:px-6 py-4 text-white"
            >
              <div className="min-w-0 pr-4">
                <p className="text-sm font-medium truncate">
                  {activeItem.title || activeItem.fileName}
                </p>
                <p className="text-xs text-white/60">
                  {formatFileSize(activeItem.fileSize)} &bull; {formatDate(activeItem.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={activeItem.fileUrl}
                  download={activeItem.fileName}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  onClick={(e) => handleDelete(activeItem._id, e)}
                  className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 transition-colors cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedIndex(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Media Stage */}
            <div className="flex-1 relative flex items-center justify-center p-4 overflow-hidden">
              {selectedIndex > 0 && (
                <button
                  onClick={handlePrev}
                  className="absolute left-3 sm:left-6 z-10 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              {activeItem.fileType === 'video' ? (
                <video
                  key={activeItem._id}
                  src={activeItem.fileUrl}
                  controls
                  autoPlay
                  playsInline
                  onClick={(e) => e.stopPropagation()}
                  className="max-h-full max-w-full rounded-xl shadow-2xl"
                />
              ) : (
                <img
                  key={activeItem._id}
                  src={activeItem.fileUrl}
                  alt={activeItem.title || activeItem.fileName}
                  onClick={(e) => e.stopPropagation()}
                  className="max-h-full max-w-full object-contain rounded-xl shadow-2xl"
                />
              )}

              {selectedIndex < filteredItems.length - 1 && (
                <button
                  onClick={handleNext}
                  className="absolute right-3 sm:right-6 z-10 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
