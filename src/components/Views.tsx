import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ABOUT_INFO } from '../data.js';
import { listMedia, uploadMedia, type MediaItem } from '../api/media.js';
import { SecureImage, SecureVideo, SecureAudio } from './SecureMedia.js';
import UploadModal from './UploadModal.js';
import PixelButton from './PixelButton.js';

export const StillLifeView: React.FC = () => {
  const [images, setImages] = useState<MediaItem[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchImages = useCallback(async () => {
    try {
      setLoadError(null);
      const list = await listMedia('stilllife');
      setImages(list);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load images');
    }
  }, []);

  useEffect(() => {
    fetchImages();
  }, [fetchImages]);

  const handleUpload = async (file: File, meta: { title: string; artist?: string; site?: string }) => {
    await uploadMedia('stilllife', file, meta);
    await fetchImages();
  };

  return (
    <div>
      <div className="mb-8 flex flex-col sm:flex-row justify-between items-center gap-4">
        <h2 className="font-pixel text-4xl uppercase">Still Life</h2>
        <PixelButton onClick={() => setUploadOpen(true)}>Upload Photo</PixelButton>
      </div>
      {loadError && (
        <p className="font-pixel text-sm text-red-600 border-2 border-red-500 p-2 mb-4">{loadError}</p>
      )}
      <div className="columns-1 sm:columns-2 md:columns-3 gap-4">
        {images.map((item) => (
          <div key={item.id} className="mb-4 break-inside-avoid">
            <SecureImage
              src={item.id}
              alt={item.title}
              className="w-full h-auto block border-4 border-brand-fg shadow-hard cursor-pointer hover:opacity-90 transition-opacity"
              watermark
            />
            <p className="font-pixel text-sm mt-2 uppercase">{item.title}</p>
            {item.artist && <p className="font-sans text-sm text-gray-600">{item.artist}</p>}
            {item.site && (
              <a href={item.site.startsWith('http') ? item.site : `https://instagram.com/${item.site.replace(/^@/, '')}`} target="_blank" rel="noopener noreferrer" className="font-sans text-sm text-brand-fg underline">{item.site}</a>
            )}
          </div>
        ))}
      </div>
      <UploadModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        section="stilllife"
        accept="image/*"
        sectionLabel="Photo"
        onUpload={handleUpload}
      />
    </div>
  );
};

export const MovingImagesView: React.FC = () => {
  const [videos, setVideos] = useState<MediaItem[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchVideos = useCallback(async () => {
    try {
      setLoadError(null);
      const list = await listMedia('videos');
      setVideos(list);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load videos');
    }
  }, []);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  const handleUpload = async (file: File, meta: { title: string; artist?: string; site?: string }) => {
    await uploadMedia('videos', file, meta);
    await fetchVideos();
  };

  return (
    <div>
      <div className="mb-8 flex flex-col sm:flex-row justify-between items-center gap-4">
        <h2 className="font-pixel text-4xl uppercase">Moving Images</h2>
        <PixelButton onClick={() => setUploadOpen(true)}>Upload Video</PixelButton>
      </div>
      {loadError && (
        <p className="font-pixel text-sm text-red-600 border-2 border-red-500 p-2 mb-4">{loadError}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {videos.map((video) => (
          <div key={video.id} className="border-4 border-brand-fg shadow-hard bg-white">
            <div className="aspect-video bg-black relative">
              <SecureVideo
                src={video.id}
                controls
                className="w-full h-full object-contain"
              >
                Your browser does not support the video tag.
              </SecureVideo>
            </div>
            <div className="p-4">
              <h3 className="font-pixel text-xl uppercase">{video.title}</h3>
              {video.artist && <p className="font-sans text-sm text-gray-600">{video.artist}</p>}
              {video.site && (
                <a href={video.site.startsWith('http') ? video.site : `https://instagram.com/${video.site.replace(/^@/, '')}`} target="_blank" rel="noopener noreferrer" className="font-sans text-sm text-brand-fg underline">{video.site}</a>
              )}
            </div>
          </div>
        ))}
      </div>
      <UploadModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        section="videos"
        accept="video/*"
        sectionLabel="Video"
        onUpload={handleUpload}
      />
    </div>
  );
};


export const MusicView: React.FC = () => {
  const [tracks, setTracks] = useState<MediaItem[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const fetchTracks = useCallback(async () => {
    try {
      setLoadError(null);
      const list = await listMedia('music');
      setTracks(list);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Failed to load music');
    }
  }, []);

  useEffect(() => {
    fetchTracks();
  }, [fetchTracks]);

  useEffect(() => {
    if (expandedId !== null) {
      const el = audioRef.current;
      if (el) el.play().catch(() => {});
    }
  }, [expandedId]);

  const handleUpload = async (file: File, meta: { title: string; artist?: string; site?: string }) => {
    await uploadMedia('music', file, meta);
    await fetchTracks();
  };

  const handleBigButtonClick = (trackId: string) => {
    if (expandedId === trackId) {
      if (isPlaying) {
        audioRef.current?.pause();
      } else {
        audioRef.current?.play();
      }
    } else {
      setExpandedId(trackId);
    }
  };

  return (
    <div>
      <div className="mb-8 flex flex-col sm:flex-row justify-between items-center gap-4">
        <h2 className="font-pixel text-4xl uppercase">Music</h2>
        <PixelButton onClick={() => setUploadOpen(true)}>Upload Audio</PixelButton>
      </div>
      {loadError && (
        <p className="font-pixel text-sm text-red-600 border-2 border-red-500 p-2 mb-4">{loadError}</p>
      )}
      <div className="space-y-4">
        {tracks.map((track) => (
          <div
            key={track.id}
            className="border-4 border-brand-fg shadow-hard bg-white p-4 sm:p-6 hover:bg-brand-accent-light transition-colors"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <button
                onClick={() => handleBigButtonClick(track.id)}
                className="font-pixel text-2xl bg-brand-accent-light border-2 border-brand-fg w-12 h-12 flex items-center justify-center hover:bg-brand-accent transition-colors"
                aria-label={expandedId === track.id && isPlaying ? 'Pause' : 'Play'}
              >
                {expandedId === track.id && isPlaying ? '⏸' : '▶'}
              </button>
              <div className="flex-1">
                <h3 className="font-pixel text-xl uppercase">{track.title}</h3>
                <p className="font-sans text-sm text-gray-600">{track.artist || '—'}</p>
                {track.site && (
                  <a href={track.site.startsWith('http') ? track.site : `https://instagram.com/${track.site.replace(/^@/, '')}`} target="_blank" rel="noopener noreferrer" className="font-sans text-sm text-brand-fg underline">{track.site}</a>
                )}
              </div>
            </div>
            {expandedId === track.id && (
              <div className="mt-4">
                <SecureAudio
                  ref={audioRef}
                  controls
                  src={track.id}
                  className="w-full"
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                >
                  Your browser does not support the audio element.
                </SecureAudio>
              </div>
            )}
          </div>
        ))}
      </div>
      <UploadModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        section="music"
        accept="audio/*"
        sectionLabel="Audio"
        onUpload={handleUpload}
      />
    </div>
  );
};

export const AboutView: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto text-center">
      <h2 className="font-pixel text-4xl uppercase mb-6">{ABOUT_INFO.name}</h2>
      <p className="font-sans text-lg leading-relaxed mb-8">{ABOUT_INFO.bio}</p>

      <div className="border-4 border-brand-fg shadow-hard bg-white p-6 mb-8">
        <h3 className="font-pixel text-2xl uppercase mb-4">Features</h3>
        <ul className="font-sans text-left space-y-2">
          <li>• Upload and share still-life photography (JPG, TIFF)</li>
          <li>• Share moving images and videos (MP4)</li>
          <li>• Upload and stream music (MP3, WAV)</li>
          <li>• Large file support (up to 500MB)</li>
          <li>• Privacy-focused storage (no AI training on your content)</li>
        </ul>
      </div>

      <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
        <h3 className="font-pixel text-2xl">Connect:</h3>
        <div className="flex flex-wrap justify-center gap-4">
          {ABOUT_INFO.socials.map(social => (
            <a
              key={social.name}
              href={social.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-pixel text-lg bg-brand-accent-light text-brand-fg border-2 border-brand-fg px-4 py-2 shadow-hard-sm hover:bg-brand-accent active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all"
            >
              {social.name}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};