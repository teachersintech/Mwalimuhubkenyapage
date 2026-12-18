export type Locale = 'en' | 'sw';

export type PublishStatus = 'draft' | 'scheduled' | 'published' | 'archived';

export const BLUEPRINT_LIMITS = {
  idMax: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  slugPattern: /^[a-z0-9-]+$/,
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  nameMax: 140,
  emailMax: 254,
  phoneMax: 32,
  subjectMax: 200,
  messageMin: 10,
  messageMax: 4000,
} as const;

export interface BilingualText {
  en: string;
  sw: string;
}

export interface SiteSettingsPublic {
  status: 'published';
  organisationName: string;
  taglineEn: string;
  taglineSw: string;
  supportMessageEn?: string;
  supportMessageSw?: string;
  missionEn?: string;
  missionSw?: string;
  visionEn?: string;
  visionSw?: string;
  logoUrl?: string;
  externalPlatformUrl?: string;
  externalPlatformOpenNewTab?: boolean;
  contactEmail?: string;
  supportEmail?: string;
  contactPhone?: string;
  locationEn?: string;
  locationSw?: string;
}

export interface PageRecord {
  id: string;
  slug: string;
  titleEn: string;
  titleSw: string;
  bodyEn: string;
  bodySw: string;
  status: PublishStatus;
  scheduledPublishAt?: string;
  isPlaceholder?: boolean;
}

export interface ProgrammeRecord {
  id: string;
  slug: string;
  category: 'teacher-development' | 'digital-education' | 'innovation' | 'collaboration';
  titleEn: string;
  titleSw: string;
  summaryEn: string;
  summarySw: string;
  imageUrl?: string;
  status: PublishStatus;
  isPlaceholder?: boolean;
}

export interface EventRecord {
  id: string;
  slug: string;
  titleEn: string;
  titleSw: string;
  descriptionEn: string;
  descriptionSw: string;
  organiserName: string;
  partnerName?: string;
  category: string;
  format: 'physical' | 'virtual' | 'hybrid';
  startAt: string;
  endAt?: string;
  registrationDeadline?: string;
  venueEn?: string;
  venueSw?: string;
  imageUrl?: string;
  videoUrl?: string;
  capacity: number;
  registeredCount: number;
  featured: boolean;
  status: PublishStatus;
  isPlaceholder?: boolean;
  agendaEn?: string[];
  agendaSw?: string[];
  ticketSummaryEn?: string;
  ticketSummarySw?: string;
}

export interface ArticleRecord {
  id: string;
  slug: string;
  category: 'news' | 'notice' | 'insight' | 'announcement';
  titleEn: string;
  titleSw: string;
  excerptEn: string;
  excerptSw: string;
  bodyEn: string;
  bodySw: string;
  authorName?: string;
  imageUrl?: string;
  publishedAt?: string;
  status: PublishStatus;
  isPlaceholder?: boolean;
}

export type CourseCategory =
  | 'english-communication'
  | 'academic-writing'
  | 'digital-ai-skills'
  | 'career-migration-english'
  | 'other';

export type CourseDeliveryMethod =
  | 'online-live'
  | 'online-self-paced'
  | 'blended'
  | 'in-person';

export type CourseAvailability = 'enquire' | 'coming-soon' | 'open' | 'closed';

export interface CourseRecord {
  id: string;
  slug: string;
  category: CourseCategory;
  titleEn: string;
  titleSw: string;
  summaryEn: string;
  summarySw: string;
  descriptionEn?: string;
  descriptionSw?: string;
  instructorName?: string;
  deliveryMethod: CourseDeliveryMethod;
  availability: CourseAvailability;
  durationLabel?: string;
  imageUrl?: string;
  enquiryUrl?: string;
  status: PublishStatus;
  scheduledPublishAt?: string;
  isPlaceholder?: boolean;
}

export interface OpportunityRecord {
  id: string;
  slug: string;
  type: 'call' | 'vacancy' | 'scholarship' | 'partnership';
  titleEn: string;
  titleSw: string;
  summaryEn: string;
  summarySw: string;
  deadline: string;
  externalUrl?: string;
  status: PublishStatus;
  isPlaceholder?: boolean;
}

export interface ResourceRecord {
  id: string;
  slug: string;
  category: 'publication' | 'report' | 'guide' | 'learning-material';
  titleEn: string;
  titleSw: string;
  descriptionEn: string;
  descriptionSw: string;
  fileUrl?: string;
  fileType?: string;
  status: 'draft' | 'published';
  isPlaceholder?: boolean;
}

export interface TeamMemberRecord {
  id: string;
  name: string;
  roleEn: string;
  roleSw: string;
  bioEn?: string;
  bioSw?: string;
  photoUrl?: string;
  sortOrder: number;
  status: 'draft' | 'published';
  isPlaceholder?: boolean;
}

export interface PartnerRecord {
  id: string;
  name: string;
  descriptionEn?: string;
  descriptionSw?: string;
  logoUrl?: string;
  websiteUrl?: string;
  verified: boolean;
  status: 'draft' | 'published';
  sortOrder: number;
}

export interface TestimonialRecord {
  id: string;
  authorName: string;
  authorRoleEn: string;
  authorRoleSw: string;
  organisation?: string;
  quoteEn: string;
  quoteSw: string;
  photoUrl?: string;
  approved: boolean;
  status: 'draft' | 'published';
  isPlaceholder?: boolean;
}
