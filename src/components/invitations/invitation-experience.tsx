"use client";

import { useEffect, useRef, useState, type SyntheticEvent, type ReactNode } from "react";
import { gsap } from "gsap";
import { motion, useReducedMotion } from "motion/react";
import { Flower2 } from "lucide-react";

interface InvitationExperienceProps {
  title: string;
  children: ReactNode;
  className?: string;
}

export function InvitationExperience({ title, children, className = "" }: InvitationExperienceProps) {
  const experienceRef = useRef<HTMLDivElement>(null);
  const envelopeRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<HTMLDivElement>(null);
  const sealRef = useRef<HTMLSpanElement>(null);
  const invitationRef = useRef<HTMLDivElement>(null);
  const hasOpenedRef = useRef(false);
  const reducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [hasRevealed, setHasRevealed] = useState(false);

  useEffect(() => {
    if (!invitationRef.current) return;
    const context = gsap.context(() => {
      gsap.set(invitationRef.current, { autoAlpha: 0, y: 34, scale: 0.985 });
      if (flapRef.current) gsap.set(flapRef.current, { transformPerspective: 900, transformOrigin: "50% 0%" });
    }, experienceRef);
    return () => context.revert();
  }, []);

  function handleToggle(event: SyntheticEvent<HTMLDetailsElement>) {
    const disclosure = event.currentTarget;
    if (!disclosure.open && hasOpenedRef.current) {
      disclosure.open = true;
      return;
    }
    if (!disclosure.open || hasOpenedRef.current) return;
    hasOpenedRef.current = true;
    setIsOpen(true);

    if (reducedMotion !== false) {
      if (envelopeRef.current) envelopeRef.current.hidden = true;
      if (invitationRef.current) gsap.set(invitationRef.current, { clearProps: "all" });
      setHasRevealed(true);
      return;
    }

    const sequence = gsap.timeline({ defaults: { overwrite: "auto" }, onComplete: () => {
      if (envelopeRef.current) envelopeRef.current.hidden = true;
      setHasRevealed(true);
    } });
    if (sealRef.current) sequence.to(sealRef.current, { scale: 0.25, rotate: -18, autoAlpha: 0, duration: 0.28, ease: "back.in(1.8)" });
    if (flapRef.current) sequence.to(flapRef.current, { rotateX: -178, duration: 0.68, ease: "power3.inOut" }, "-=0.08");
    if (envelopeRef.current) sequence.to(envelopeRef.current, { y: 20, scale: 0.97, autoAlpha: 0, duration: 0.42, ease: "power2.in" }, "-=0.18");
    if (invitationRef.current) sequence.to(invitationRef.current, { y: 0, scale: 1, autoAlpha: 1, duration: 0.72, ease: "power3.out" }, "-=0.16");
  }

  function keepInvitationOpen(event: React.MouseEvent<HTMLElement>) {
    if (hasOpenedRef.current) event.preventDefault();
  }

  const floatDuration = reducedMotion === false ? 5.8 : 0;
  return <div ref={experienceRef} className={`invitation-experience mx-auto w-full ${className}`}>
    <details className="group" onToggle={handleToggle}>
      <summary onClick={keepInvitationOpen} aria-label={isOpen ? `${title} invitation is open` : `Open the ${title} invitation`} className="mx-auto block max-w-2xl cursor-pointer list-none outline-none [&::-webkit-details-marker]:hidden">
        <div ref={envelopeRef} aria-hidden="true" className="invitation-envelope relative mx-auto grid aspect-[1.55/1] w-full max-w-xl place-items-center overflow-hidden rounded-[1.8rem] border border-[#b88a72]/50 bg-[radial-gradient(ellipse_at_50%_15%,#fff8eb_0%,transparent_56%),linear-gradient(145deg,#e9d1b8,#d6b49a_52%,#c9997d)] shadow-[0_35px_90px_rgba(57,38,28,0.25)]">
          <motion.span aria-hidden="true" className="absolute left-[15%] top-[22%] text-[#6f8064]/75" animate={floatDuration ? { y: [0, -7, 0], rotate: [-8, -3, -8] } : undefined} transition={floatDuration ? { duration: floatDuration, repeat: Infinity, ease: "easeInOut" } : undefined}><Flower2 className="size-10" strokeWidth={1} /></motion.span>
          <motion.span aria-hidden="true" className="absolute right-[16%] top-[26%] rotate-12 text-[#ae7767]/65" animate={floatDuration ? { y: [0, 6, 0], rotate: [12, 19, 12] } : undefined} transition={floatDuration ? { duration: floatDuration + 1.2, repeat: Infinity, ease: "easeInOut" } : undefined}><Flower2 className="size-7" strokeWidth={1} /></motion.span>
          <div ref={flapRef} className="invitation-envelope-flap absolute inset-x-0 top-0 z-[1] h-[58%] bg-[linear-gradient(160deg,#f4e3d0,#dfc0a6)]" />
          <div className="absolute inset-x-0 bottom-0 z-[2] h-[64%] bg-[linear-gradient(180deg,#e1c3a8,#c99a7d)] [clip-path:polygon(0_0,50%_53%,100%_0,100%_100%,0_100%)]" />
          <span ref={sealRef} className="invitation-wax-seal relative z-[3] grid size-16 place-items-center rounded-full border border-[#e8c7a5] bg-[radial-gradient(circle_at_35%_28%,#bd8a70,#8c554a_72%)] text-[#f8e8d0] shadow-[0_6px_18px_rgba(65,34,27,0.38)] sm:size-[4.5rem]"><Flower2 aria-hidden="true" className="size-7" strokeWidth={1.2} /></span>
          <span className="absolute inset-x-0 bottom-5 z-[4] text-center text-[0.65rem] font-medium uppercase tracking-[0.24em] text-[#49352f]">Made for your celebration</span>
        </div>
        {isOpen && <span className="mt-3 block text-center text-xs text-muted-foreground">Invitation opened · {title}</span>}
        {!isOpen && <span className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-foreground"><span className="grid size-8 place-items-center rounded-full border border-brand-rose-gold/40 bg-card"><Flower2 aria-hidden="true" className="size-4 text-brand-rose-gold" /></span>Open your invitation</span>}
      </summary>
      <div ref={invitationRef} id="invitation-content" className="invitation-experience-content mt-5">
        <p className="sr-only" role="status">{hasRevealed ? `${title} invitation is ready to explore.` : "Opening invitation."}</p>
        {children}
      </div>
    </details>
  </div>;
}
