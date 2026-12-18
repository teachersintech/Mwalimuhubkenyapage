export const SITE_CANONICAL_ORIGIN = 'https://teachersintech.github.io/Mwalimuhubkenyapage';

export const OFFICIAL_EMAILS = {
  info: 'info@mwalimuhubafrica.org',
  support: 'supportcentre@mwalimuhubafrica.org',
} as const;

export const TEACHERS_WITH_IDEAS_MAILTO_SUBJECT = 'Interest in Teachers with Ideas';

export const TEACHERS_WITH_IDEAS_MAILTO_BODY = `Hello Teachers in Tech team,

I am interested in the Teachers with Ideas exhibition and would like to receive updates and participation details when available.

Name:
School / Organisation:
Role:
Email:
Phone:
Area of Interest:

Thank you.`;

export function buildTeachersWithIdeasMailto(): string {
  const subject = encodeURIComponent(TEACHERS_WITH_IDEAS_MAILTO_SUBJECT);
  const body = encodeURIComponent(TEACHERS_WITH_IDEAS_MAILTO_BODY);
  return `mailto:${OFFICIAL_EMAILS.info}?subject=${subject}&body=${body}`;
}

export function buildAssetUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}
