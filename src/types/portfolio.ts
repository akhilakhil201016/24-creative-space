export type VideoCategory =
  | 'Cinematic Reels'
  | 'Short Films'
  | 'Instagram Reels'
  | 'Music Videos'
  | 'Promotional Videos'
  | 'Commercial Edits'
  | 'Travel Films'
  | 'Creative Experiments';

export type DesignCategory =
  | 'Movie Posters'
  | 'Cinematic Posters'
  | 'Promotional Posters'
  | 'Social Media Designs'
  | 'Branding'
  | 'Typography'
  | 'Photo Manipulation'
  | 'Creative Compositions'
  | 'Advertising Designs';

export interface VideoProject {
  id: string;
  title: string;
  category: VideoCategory;
  year: string;
  duration: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  isTemplateSlot: boolean;
  aspectVariant: 'landscape' | 'portrait';
}

export interface DesignProject {
  id: string;
  title: string;
  category: DesignCategory;
  year: string;
  description: string;
  imageUrl: string;
  artworkPreset:
    | 'eclipse'
    | 'prism'
    | 'kinetic'
    | 'svg-logo'
    | 'svg-monochrome'
    | 'svg-typography'
    | 'svg-poster'
    | 'svg-branding';
  layoutSize: 'tall' | 'wide' | 'square';
  isTemplateSlot: boolean;
  isMonochromeBox?: boolean;
  hasReelWorks?: boolean;
  hasPosterWorks?: boolean;
  hasLongVideoWorks?: boolean;
  hasBrandingWorks?: boolean;
}

export interface PosterWorkItem {
  id: string;
  indexLabel: string;
  title: string;
  category: DesignCategory;
  imageUrl: string;
  description: string;
}

export type BrandingWorkItem = PosterWorkItem;

export interface LongVideoWorkItem {
  id: string;
  indexLabel: string;
  title: string;
  category: string;
  duration: string;
  thumbnailUrl: string;
  videoUrl: string;
  description: string;
}

export interface ServiceItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  description: string;
  deliverables: string[];
  iconType: 'film' | 'layers' | 'sparkles';
}

export interface ContactInfo {
  whatsappNumber: string;
  whatsappDisplay: string;
  phoneNumber: string;
  email: string;
  instagramUrl: string;
  youtubeUrl: string;
  facebookUrl: string;
  locationLabel: string;
}

export interface StudioProfile {
  brandName: string;
  tagline: string;
  directorPortraitUrl: string;
  aboutHeading: string;
  aboutDescription: string;
  showreelVideoUrl: string;
  showreelPosterUrl: string;
  showreelTitle: string;
}

export interface PortfolioData {
  profile: StudioProfile;
  videos: VideoProject[];
  designs: DesignProject[];
  services: ServiceItem[];
  contact: ContactInfo;
}

export interface ContactSubmissionPayload {
  fullName: string;
  email: string;
  category: string;
  budget?: string;
  description: string;
}

export interface ContactSubmissionResponse {
  id: string;
  receivedAt: string;
  whatsappRedirectUrl: string;
  mailtoRedirectUrl?: string;
  gmailComposeUrl?: string;
  summary?: ContactSubmissionPayload;
  message: string;
}
