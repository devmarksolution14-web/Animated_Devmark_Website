"use client";

import { useEffect, useRef, useState } from "react";
import Particles, { ParticlesProvider } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";
import type { Container, Engine, ISourceOptions } from "@tsparticles/engine";
import gsap from "gsap";

const options: ISourceOptions = {
  fullScreen: { enable: false },
  background: { color: { value: "transparent" } },
  fpsLimit: 60,
  detectRetina: true,
  particles: {
    number: { value: 62, density: { enable: true, width: 1100, height: 700 } },
    color: { value: ["#ffd500", "#f1f1ed", "#777770"] },
    shape: { type: "circle" },
    opacity: { value: { min: 0.18, max: 0.72 } },
    size: { value: { min: 1, max: 3 } },
    links: { enable: true, distance: 145, color: "#ffd500", opacity: 0.13, width: 1 },
    move: { enable: true, speed: 0.48, direction: "none", random: true, outModes: { default: "out" } },
  },
  interactivity: {
    detectsOn: "window",
    events: { onHover: { enable: true, mode: ["grab", "repulse"] }, onClick: { enable: true, mode: "push" }, resize: { enable: true } },
    modes: {
      grab: { distance: 170, links: { opacity: 0.42 } },
      repulse: { distance: 90, duration: 0.45, speed: 0.65 },
      push: { quantity: 5 },
    },
  },
};

// Phones / touch: fewer particles, shorter links, a lower frame cap and no
// pointer interactivity, so scrolling past the hero stays smooth.
const liteOptions: ISourceOptions = {
  ...options,
  fpsLimit: 30,
  detectRetina: false,
  particles: {
    ...options.particles,
    number: { value: 26, density: { enable: true, width: 1100, height: 700 } },
    links: { enable: true, distance: 110, color: "#ffd500", opacity: 0.13, width: 1 },
  },
  interactivity: { events: { onHover: { enable: false }, onClick: { enable: false }, resize: { enable: true } } },
};

const init = async (engine: Engine) => loadSlim(engine);

function Scene() {
  const [particleOptions, setParticleOptions] = useState<ISourceOptions | null>(null);
  const particles = useRef<Container | undefined>(undefined);
  const heroVisible = useRef(true);

  useEffect(() => {
    const lite = window.matchMedia("(max-width: 800px), (pointer: coarse)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only media query read after hydration
    setParticleOptions(lite ? liteOptions : options);

    const hero = document.querySelector<HTMLElement>(".growth-hero");
    if (!hero) return;

    // Pause the hero animations (particles and intro tweens) while the hero is off-screen.
    const observer = new IntersectionObserver(([entry]) => {
      heroVisible.current = entry.isIntersecting;
      if (entry.isIntersecting) particles.current?.play();
      else particles.current?.pause();
    });
    observer.observe(hero);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => observer.disconnect();

    const context = gsap.context(() => {
      gsap.timeline({ defaults: { ease: "power4.out" } })
        .from(".growth-word", { yPercent: 115, opacity: 0, duration: 1, stagger: 0.1 })
        .from(".growth-kicker", { y: 18, opacity: 0, duration: 0.65 }, "-=.45")
        .from(".growth-lead, .growth-actions, .growth-scroll", { y: 22, opacity: 0, stagger: 0.1, duration: 0.7 }, "-=.45");
    }, hero);

    return () => { observer.disconnect(); context.revert(); };
  }, []);

  if (!particleOptions) return null;
  return (
    <Particles
      id="growth-particles"
      className="growth-particles"
      options={particleOptions}
      particlesLoaded={async (container) => {
        particles.current = container;
        if (!heroVisible.current) container?.pause();
      }}
    />
  );
}

export default function HeroMotion() {
  return <ParticlesProvider init={init}><Scene /></ParticlesProvider>;
}
