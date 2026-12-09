import Image from "next/image";
import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MapPin, Pause, Play, Volume2, VolumeX } from "lucide-react";
import type { InvitationRenderData } from "@/components/builder/invitation-schema";
import type { InvitationSectionKey } from "@/lib/templates-api";
import { formatInvitationDate, formatInvitationLocalTime, getInvitationTimeZoneLabel, invitationLocalDateTimeToInstant, isValidIanaTimeZone } from "@/lib/invitation-time";

export interface InvitationSectionProps {
  data: InvitationRenderData;
  title: string;
  accent: string;
  artworkUrl?: string;
  showEmptyState?: boolean;
}

function subscribeToMinute(callback: () => void) {
  const timer = window.setInterval(callback, 60_000);
  return () => window.clearInterval(timer);
}
function getMinuteSnapshot() { return Math.floor(Date.now() / 60_000); }
function getServerMinuteSnapshot() { return 0; }

function InvitationCountdown({ date, time, timeZone, accent, showEmptyState = false }: { date: string; time: string; timeZone: string; accent: string; showEmptyState?: boolean }) {
  const currentMinute = useSyncExternalStore(subscribeToMinute, getMinuteSnapshot, getServerMinuteSnapshot);
  const reduceMotion = useReducedMotion();
  if (!date || !time || !timeZone || !isValidIanaTimeZone(timeZone)) return showEmptyState ? <p className="mx-auto mt-5 max-w-sm text-center text-xs leading-5 text-muted-foreground">Add a wedding date, time, and valid IANA time zone to show the countdown.</p> : null;
  const target = invitationLocalDateTimeToInstant(date, time, timeZone);
  if (target === null) return showEmptyState ? <p className="mx-auto mt-5 max-w-sm text-center text-xs leading-5 text-muted-foreground">This local time does not exist because of a daylight-saving clock change. Check the event time.</p> : null;
  const milliseconds = target - currentMinute * 60_000;
  if (milliseconds <= 0) return <p role="status" className="mx-auto mt-7 w-fit rounded-full border px-4 py-2 text-xs uppercase tracking-[0.15em]" style={{ borderColor: `${accent}50`, color: accent }}>The scheduled start time has passed.</p>;
  const minutesTotal = Math.floor(milliseconds / 60_000);
  const values = [Math.floor(minutesTotal / 1440), Math.floor((minutesTotal % 1440) / 60), minutesTotal % 60];
  const labels = ["Days", "Hours", "Minutes"];
  return <dl aria-label={`${values[0]} days, ${values[1]} hours and ${values[2]} minutes until the wedding`} className="mx-auto mt-9 grid max-w-sm grid-cols-3 gap-2 text-center">
    {values.map((value, index) => <div key={labels[index]} className="rounded-xl border border-current/10 bg-white/65 px-2 py-3"><dt className="text-[0.6rem] uppercase tracking-[0.16em]" style={{ color: accent }}>{labels[index]}</dt><dd className="mt-1 overflow-hidden font-heading text-2xl tabular-nums"><AnimatePresence mode="popLayout" initial={false}><motion.span key={value} className="inline-block" initial={reduceMotion === false ? { y: 10, opacity: 0.7 } : false} animate={{ y: 0, opacity: 1 }} exit={reduceMotion === false ? { y: -10, opacity: 0.7 } : undefined} transition={{ duration: reduceMotion === false ? 0.25 : 0 }}>{String(value).padStart(2, "0")}</motion.span></AnimatePresence></dd></div>)}
  </dl>;
}

function display(value: string) { return value.trim(); }
function SectionFrame({ title, accent, children, id }: { title: string; accent: string; children: ReactNode; id: string }) {
  return <section id={id} className="px-6 py-9 sm:px-10" style={{ borderTop: `1px solid ${accent}35` }}><p className="mb-4 text-center text-[0.65rem] uppercase tracking-[0.24em]" style={{ color: accent }}>{title}</p>{children}</section>;
}

export function CoverSection({ data, accent, artworkUrl, showEmptyState }: InvitationSectionProps) {
  const names = [data.bride.firstName || "Bride", data.groom.firstName || "Groom"].join(" & ");
  const coverUrl = data.gallery.coverImage?.url || artworkUrl;
  return <section id="cover" className="relative isolate grid min-h-[31rem] place-items-center overflow-hidden px-8 py-14 text-center" style={{ backgroundColor: `${accent}12` }}>
    {coverUrl && <><Image src={coverUrl} alt="" fill sizes="(max-width: 768px) 100vw, 720px" className="-z-20 object-cover opacity-30" /><div className="absolute inset-0 -z-10 bg-white/50" /></>}
    <div className="relative max-w-lg"><span aria-hidden="true" className="mx-auto mb-7 block h-px w-20" style={{ backgroundColor: accent }} /><p className="text-xs uppercase tracking-[0.26em]" style={{ color: accent }}>Together with their families</p>{(data.bride.photo || data.groom.photo) && <div className="mx-auto mt-6 flex max-w-xs items-center justify-center gap-4">{data.bride.photo && <Image src={data.bride.photo.url} alt={`${data.bride.firstName || "Bride"} portrait`} width={112} height={112} sizes="112px" className="size-20 rounded-full border-2 border-white/80 object-cover shadow-md sm:size-24" />}{data.groom.photo && <Image src={data.groom.photo.url} alt={`${data.groom.firstName || "Groom"} portrait`} width={112} height={112} sizes="112px" className="size-20 rounded-full border-2 border-white/80 object-cover shadow-md sm:size-24" />}</div>}<h1 className="mt-6 text-5xl leading-tight sm:text-6xl">{names}</h1><p className="mt-5 text-sm uppercase tracking-[0.2em]" style={{ color: accent }}>{formatInvitationDate(data.dateTime.weddingDate) || (showEmptyState ? "Add the wedding date" : "")}{data.dateTime.weddingTime ? ` · ${formatInvitationLocalTime(data.dateTime.weddingTime)}` : ""}</p>{data.message.headline && <p className="mt-6 text-lg italic">{data.message.headline}</p>}<InvitationCountdown date={data.dateTime.weddingDate} time={data.dateTime.weddingTime} timeZone={data.dateTime.timeZone} accent={accent} showEmptyState={showEmptyState} /><span aria-hidden="true" className="mx-auto mt-8 block h-px w-20" style={{ backgroundColor: accent }} /></div>
  </section>;
}

export function FamilySection({ data, title, accent, showEmptyState }: InvitationSectionProps) {
  const line = data.family.hostLine || [data.bride.parents, data.groom.parents].filter(Boolean).join(" · ");
  if (!line && !data.family.brideFamily && !data.family.groomFamily) return showEmptyState ? <SectionFrame id="family" title={title} accent={accent}><p className="text-center text-sm text-muted-foreground">Family details can be added when you are ready.</p></SectionFrame> : null;
  return <SectionFrame id="family" title={title} accent={accent}><div className="mx-auto max-w-xl space-y-2 text-center text-sm leading-6"><p>{line}</p>{data.family.brideFamily && <p>{data.family.brideFamily}</p>}{data.family.groomFamily && <p>{data.family.groomFamily}</p>}</div></SectionFrame>;
}

function mapsSearchUrl(query: string) { return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`; }

function localScheduleInstant(date: string, time: string, timeZone: string) {
  return invitationLocalDateTimeToInstant(date, time, timeZone);
}

function timeZoneForEvent(date: string, time: string, timeZone: string) {
  if (!timeZone) return "Time zone not set";
  if (!isValidIanaTimeZone(timeZone)) return "Invalid time zone";
  return getInvitationTimeZoneLabel(date, time, timeZone) || "Local time unavailable";
}

export function ScheduleSection({ data, title, accent, showEmptyState }: InvitationSectionProps) {
  if (data.eventSchedule.events.length === 0) return showEmptyState ? <SectionFrame id="eventSchedule" title={title} accent={accent}><p className="text-center text-sm text-muted-foreground">Add the ceremony, reception, and other events to show the schedule.</p></SectionFrame> : null;
  const events = data.eventSchedule.events.map((event, originalIndex) => ({ event, originalIndex, date: event.date, time: event.time })).sort((first, second) => {
    const firstTime = localScheduleInstant(first.date, first.time, data.dateTime.timeZone);
    const secondTime = localScheduleInstant(second.date, second.time, data.dateTime.timeZone);
    if (firstTime === null && secondTime === null) return first.originalIndex - second.originalIndex;
    if (firstTime === null) return 1;
    if (secondTime === null) return -1;
    return firstTime - secondTime || first.originalIndex - second.originalIndex;
  });
  return <SectionFrame id="eventSchedule" title={title} accent={accent}><ol className="relative mx-auto max-w-2xl before:absolute before:bottom-7 before:left-[1.05rem] before:top-7 before:w-px before:bg-current/15 sm:before:left-[1.35rem]">{events.map(({ event, originalIndex, date, time }, index) => {
    const dateLabel = formatInvitationDate(date);
    const timeLabel = formatInvitationLocalTime(time);
    const placeQuery = [event.venueName, event.address].filter(Boolean).join(", ");
    return <li key={`${event.title}-${originalIndex}`} className="relative pb-5 pl-12 last:pb-0 sm:pl-16"><span aria-hidden="true" className="absolute left-2 top-5 grid size-5 place-items-center rounded-full border-2 bg-background text-[0.55rem] sm:left-2.5 sm:size-7" style={{ borderColor: accent, color: accent }}>{String(index + 1).padStart(2, "0")}</span><article className="rounded-2xl border border-border/70 p-4 sm:p-5" style={{ backgroundColor: `${accent}08` }}><div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-heading text-xl sm:text-2xl">{event.title || "Wedding event"}</h3><p className="text-right text-xs text-muted-foreground">{timeZoneForEvent(date, time, data.dateTime.timeZone)}</p></div><p className="mt-2 text-sm font-medium">{dateLabel || "Date to be announced"}{timeLabel ? ` · ${timeLabel}` : " · Time to be announced"}</p>{event.venueName && <p className="mt-3 text-sm">{event.venueName}</p>}{event.address && <p className="mt-1 whitespace-pre-line text-sm leading-6 text-muted-foreground">{event.address}</p>}{placeQuery && <a href={mapsSearchUrl(placeQuery)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-xs font-medium" style={{ borderColor: `${accent}55`, color: accent }}><MapPin aria-hidden="true" className="size-3.5" />Map this event<span className="sr-only"> (opens in a new tab)</span></a>}</article></li>;
  })}</ol></SectionFrame>;
}

export function VenueSection({ data, title, accent, showEmptyState }: InvitationSectionProps) {
  const address = [data.venue.addressLine1, data.venue.addressLine2, data.venue.city, data.venue.region, data.venue.postalCode, data.venue.country].filter(Boolean).join(", ");
  if (!data.venue.name && !address && !data.venue.mapUrl) return showEmptyState ? <SectionFrame id="venue" title={title} accent={accent}><p className="text-center text-sm text-muted-foreground">Venue details will be shared soon.</p></SectionFrame> : null;
  const mapUrl = display(data.venue.mapUrl) || (address ? mapsSearchUrl([data.venue.name, address].filter(Boolean).join(", ")) : "");
  return <SectionFrame id="venue" title={title} accent={accent}><div className="mx-auto max-w-xl rounded-2xl border p-6 text-center sm:p-8" style={{ borderColor: `${accent}35`, backgroundColor: `${accent}08` }}><h3 className="font-heading text-2xl">{data.venue.name || (showEmptyState ? "Wedding venue" : "")}</h3>{address && <p className="mt-2 text-sm leading-6">{address}</p>}{mapUrl && <a className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-white" style={{ backgroundColor: accent }} href={mapUrl} target="_blank" rel="noopener noreferrer"><MapPin aria-hidden="true" className="size-4" />{data.venue.mapUrl ? "Open venue map" : "View in Google Maps"}<span className="sr-only"> (opens in a new tab)</span></a>}</div></SectionFrame>;
}

export function MessageSection({ data, title, accent, showEmptyState }: InvitationSectionProps) {
  if (!data.message.headline && !data.message.body) return showEmptyState ? <SectionFrame id="message" title={title} accent={accent}><p className="text-center text-sm text-muted-foreground">Add a personal note for your guests.</p></SectionFrame> : null;
  return <SectionFrame id="message" title={title} accent={accent}><div className="mx-auto max-w-xl text-center"><h3 className="font-heading text-2xl">{data.message.headline}</h3><p className="mt-3 whitespace-pre-line text-sm leading-7">{data.message.body}</p></div></SectionFrame>;
}

export function GallerySection({ data, title, accent, showEmptyState }: InvitationSectionProps) {
  const photos = data.gallery.photos.filter((photo) => photo.url);
  if (photos.length === 0) return showEmptyState ? <SectionFrame id="gallery" title={title} accent={accent}><p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">Add wedding photos to create a gallery.</p></SectionFrame> : null;
  return <SectionFrame id="gallery" title={title} accent={accent}><ul className="mx-auto grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-3">{photos.map((photo, index) => <li key={`${photo.url}-${index}`} className="relative aspect-[4/5] overflow-hidden rounded-xl"><Image src={photo.url} alt={photo.altText || photo.caption || "Wedding gallery photo"} fill sizes="(max-width: 640px) 50vw, 240px" className="object-cover" />{photo.caption && <p className="absolute inset-x-0 bottom-0 bg-black/55 p-2 text-center text-xs text-white">{photo.caption}</p>}</li>)}</ul></SectionFrame>;
}

function formatAudioTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export function MusicSection({ data, title, accent, showEmptyState }: InvitationSectionProps) {
  if (!data.music.trackUrl) return showEmptyState ? <SectionFrame id="music" title={title} accent={accent}><p className="text-center text-sm text-muted-foreground">Add an optional Cloudinary audio track. It will only play when a guest presses play.</p></SectionFrame> : null;
  return <SectionFrame id="music" title={title} accent={accent}><BackgroundMusicPlayer key={data.music.trackUrl} trackUrl={data.music.trackUrl} trackTitle={data.music.trackTitle} accent={accent} /></SectionFrame>;
}

function BackgroundMusicPlayer({ trackUrl, trackTitle, accent }: { trackUrl: string; trackTitle: string; accent: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  async function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;
    setError("");
    if (audio.paused) {
      setIsLoading(true);
      try { await audio.play(); } catch { setIsLoading(false); setError("This audio could not be played. Please try again."); }
    } else audio.pause();
  }

  function toggleMute() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setIsMuted(audio.muted);
  }

  return <div className="mx-auto max-w-md rounded-2xl border p-5 sm:p-6" style={{ borderColor: `${accent}35`, backgroundColor: `${accent}08` }}><div className="flex items-center gap-4"><button type="button" onClick={() => void togglePlayback()} aria-label={isPlaying ? "Pause background music" : "Play background music"} className="grid size-12 shrink-0 place-items-center rounded-full text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2" style={{ backgroundColor: accent }} disabled={isLoading}>{isPlaying ? <Pause aria-hidden="true" className="size-5" /> : <Play aria-hidden="true" className="size-5 translate-x-0.5" />}</button><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{trackTitle || "Background music"}</p><p className="mt-1 text-xs text-muted-foreground">{isLoading ? "Loading audio…" : isPlaying ? "Now playing" : "Ready when you are"}</p></div><button type="button" onClick={toggleMute} aria-label={isMuted ? "Unmute background music" : "Mute background music"} aria-pressed={isMuted} className="grid size-10 place-items-center rounded-full border border-border bg-background"><span className="sr-only">{isMuted ? "Unmute" : "Mute"}</span>{isMuted ? <VolumeX aria-hidden="true" className="size-4" /> : <Volume2 aria-hidden="true" className="size-4" />}</button></div><div className="mt-5 flex items-center gap-3 text-xs tabular-nums text-muted-foreground"><span>{formatAudioTime(currentTime)}</span><input type="range" min={0} max={duration || 0} step={0.1} value={Math.min(currentTime, duration || 0)} onChange={(event) => { const value = Number(event.currentTarget.value); if (audioRef.current) audioRef.current.currentTime = value; setCurrentTime(value); }} disabled={!duration} aria-label="Seek background music" aria-valuetext={`${formatAudioTime(currentTime)} of ${formatAudioTime(duration)}`} className="min-w-0 flex-1 accent-[var(--brand-rose-gold)] disabled:opacity-40" /><span>{formatAudioTime(duration)}</span></div>{error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}<audio ref={audioRef} src={trackUrl} preload="none" aria-label={trackTitle || "Wedding background music"} onPlay={() => { setIsPlaying(true); setIsLoading(false); }} onPause={() => { setIsPlaying(false); setIsLoading(false); }} onWaiting={() => setIsLoading(true)} onCanPlay={() => setIsLoading(false)} onEnded={() => { setIsPlaying(false); setCurrentTime(0); }} onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)} onLoadedMetadata={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)} onError={() => { setIsLoading(false); setIsPlaying(false); setError("This audio track is currently unavailable."); }} className="sr-only" /></div>;
}

export function AdditionalDetailsSection({ data, title, accent, showEmptyState }: InvitationSectionProps) {
  const items = [["Dress code", data.additionalDetails.dressCode], ["Accommodation", data.additionalDetails.accommodation], ["Parking", data.additionalDetails.parking], ["Gift note", data.additionalDetails.giftNote], ["A note for guests", data.additionalDetails.otherNotes]] as const;
  const present = items.filter(([, value]) => value.trim());
  if (present.length === 0) return showEmptyState ? <SectionFrame id="additionalDetails" title={title} accent={accent}><p className="text-center text-sm text-muted-foreground">Extra guest details are optional and can be added here.</p></SectionFrame> : null;
  return <SectionFrame id="additionalDetails" title={title} accent={accent}><dl className="mx-auto grid max-w-2xl gap-4 sm:grid-cols-2">{present.map(([label, value]) => <div key={label} className="text-center"><dt className="text-xs uppercase tracking-widest" style={{ color: accent }}>{label}</dt><dd className="mt-1 whitespace-pre-line text-sm leading-6">{value}</dd></div>)}</dl></SectionFrame>;
}

export const sectionTitles: Record<InvitationSectionKey, string> = {
  cover: "The invitation", family: "With their families", eventSchedule: "The celebration", venue: "The venue",
  message: "A personal note", gallery: "A few moments", music: "A song for you", additionalDetails: "For our guests",
};
