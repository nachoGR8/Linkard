import { normalizeUrl } from '../lib/links'

function IconLink({ href, label, children }) {
  if (!href) return null
  return (
    <a
      className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white transition-colors duration-200 hover:bg-slate-50"
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      title={label}
    >
      {children}
    </a>
  )
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5ZM0.5 23.5h4V7.5h-4v16ZM8 7.5h3.83v2.19h.05c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1v9.77h-4v-8.66c0-2.07-.04-4.73-2.88-4.73-2.88 0-3.32 2.25-3.32 4.58v8.81H8v-16Z" />
    </svg>
  )
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9A5.5 5.5 0 0 1 16.5 22h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm6.25-2.75a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z" />
    </svg>
  )
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm7.93 9h-3.14a15.8 15.8 0 0 0-1.45-6.04A8.02 8.02 0 0 1 19.93 11ZM12 4c.9 0 2.5 2.35 3.26 7H8.74C9.5 6.35 11.1 4 12 4ZM4.07 13h3.14c.25 2.16.8 4.2 1.45 6.04A8.02 8.02 0 0 1 4.07 13Zm3.14-2H4.07a8.02 8.02 0 0 1 4.59-6.04A15.8 15.8 0 0 0 7.21 11ZM12 20c-.9 0-2.5-2.35-3.26-7h6.52C14.5 17.65 12.9 20 12 20Zm3.34-.96c.66-1.83 1.2-3.88 1.45-6.04h3.14a8.02 8.02 0 0 1-4.59 6.04Z" />
    </svg>
  )
}

export default function SocialLinks({ linkedin, instagram, website }) {
  const linkedinUrl = normalizeUrl(linkedin)
  const instagramUrl = normalizeUrl(instagram)
  const websiteUrl = normalizeUrl(website)

  return (
    <div className="flex flex-wrap items-center gap-2 text-slate-900">
      <IconLink href={linkedinUrl} label="LinkedIn">
        <LinkedInIcon />
      </IconLink>
      <IconLink href={instagramUrl} label="Instagram">
        <InstagramIcon />
      </IconLink>
      <IconLink href={websiteUrl} label="Web">
        <GlobeIcon />
      </IconLink>
    </div>
  )
}
