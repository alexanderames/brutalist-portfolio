import type { PageView } from './types.js';

// Media is loaded from the API (persisted uploads). No hardcoded samples.
export const STILL_LIFE_IMAGES: string[] = [];
export const MOVING_IMAGES_VIDEOS: { id: number; title: string; thumbnail: string; videoUrl: string }[] = [];
export const MUSIC_TRACKS: { id: number; title: string; artist: string; duration: string; audioUrl: string }[] = [];

export const ABOUT_INFO = {
    name: "Media Share",
    bio: "A platform for sharing still-life photography, moving images, and music. Upload your creative work and explore what others have shared. Built with brutalist design principles and a focus on simplicity.",
    socials: [
        { name: 'Instagram', url: 'https://www.instagram.com/adubsqz/' },
        { name: 'GitHub', url: 'https://github.com' },
    ]
};



