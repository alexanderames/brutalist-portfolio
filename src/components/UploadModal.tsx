import React, { useState, useRef } from 'react';
import PixelButton from './PixelButton';
import type { MediaSection } from '../api/media';

export interface UploadMeta {
  title: string;
  artist?: string;
  site?: string;
}

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  section: MediaSection;
  accept: string;
  sectionLabel: string;
  onUpload: (file: File, meta: UploadMeta) => Promise<void>;
}

const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  section,
  accept,
  sectionLabel,
  onUpload,
}) => {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [site, setSite] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    setFile(f || null);
    if (f && !title.trim()) setTitle(f.name.replace(/\.[^/.]+$/, ''));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const finalTitle = title.trim() || file?.name?.replace(/\.[^/.]+$/, '') || 'Untitled';
    if (!file) {
      setError('Please choose a file.');
      return;
    }
    setSubmitting(true);
    try {
      await onUpload(file, {
        title: finalTitle,
        artist: artist.trim() || undefined,
        site: site.trim() || undefined,
      });
      setTitle('');
      setArtist('');
      setSite('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!submitting) {
      setError(null);
      setTitle('');
      setArtist('');
      setSite('');
      setFile(null);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={handleClose}>
      <div
        className="bg-white border-4 border-brand-fg shadow-hard max-w-md w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-pixel text-2xl uppercase mb-4">Upload {sectionLabel}</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="font-pixel text-sm uppercase block mb-1">File *</label>
            <input
              ref={fileInputRef}
              type="file"
              accept={accept}
              onChange={handleFileChange}
              className="block w-full text-sm border-2 border-brand-fg p-2 font-sans"
            />
            {file && <p className="font-sans text-sm text-gray-600 mt-1">{file.name}</p>}
          </div>
          <div>
            <label className="font-pixel text-sm uppercase block mb-1">Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Untitled"
              className="w-full border-2 border-brand-fg p-2 font-sans"
            />
          </div>
          <div>
            <label className="font-pixel text-sm uppercase block mb-1">Artist (optional)</label>
            <input
              type="text"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="Artist name"
              className="w-full border-2 border-brand-fg p-2 font-sans"
            />
          </div>
          <div>
            <label className="font-pixel text-sm uppercase block mb-1">Site / Instagram (optional)</label>
            <input
              type="text"
              value={site}
              onChange={(e) => setSite(e.target.value)}
              placeholder="https://... or @handle"
              className="w-full border-2 border-brand-fg p-2 font-sans"
            />
          </div>
          {error && (
            <p className="font-pixel text-sm text-red-600 border-2 border-red-500 p-2">{error}</p>
          )}
          <div className="flex gap-3 justify-end pt-2">
            <PixelButton type="button" onClick={handleClose} disabled={submitting}>
              Cancel
            </PixelButton>
            <PixelButton type="submit" disabled={submitting}>
              {submitting ? 'Uploading…' : 'Upload'}
            </PixelButton>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UploadModal;
