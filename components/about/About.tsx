"use client";

import { Fragment, useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const STATEMENT = "We unite strategy, design, and engineering to turn ambitious ideas into distinctive digital products that move businesses forward.";

export default function About() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const core = section?.querySelector<HTMLElement>(".growth-core");
    if (!section || !core || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);

    // Engine loops run only while the section is on screen.
    const loops: gsap.core.Tween[] = [];
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      loops.forEach((loop) => (visible ? loop.resume() : loop.pause()));
    });
    observer.observe(section);

    const media = gsap.matchMedia();
    const context = gsap.context(() => {
      // Panel slide-up (tablet/desktop): the hero stays pinned while this section
      // scrolls up over it, and the hero fades back as it is covered.
      media.add("(min-width: 801px)", () => {
        const hero = document.querySelector<HTMLElement>(".growth-hero");
        if (!hero) return;
        ScrollTrigger.create({ trigger: hero, start: "top top", end: "bottom top", pin: true, pinSpacing: false });
        gsap.to(hero, {
          opacity: 0, scale: 0.94, ease: "none",
          scrollTrigger: { trigger: section, start: "top bottom", end: "top 30%", scrub: true },
        });
      });

      // Statement: each word rises out of its own mask, in reading order, tied to scroll.
      gsap.from(".about-ed__w", {
        yPercent: 110, ease: "none", stagger: 0.12,
        scrollTrigger: { trigger: ".about-ed__statement", start: "top 88%", end: "top 38%", scrub: 0.6 },
      });
      gsap.from(".about-ed__lead, .about-ed__aside", {
        y: 28, opacity: 0, duration: 0.9, stagger: 0.12, ease: "power3.out",
        scrollTrigger: { trigger: ".about-ed__intro", start: "top 82%", once: true },
      });
      gsap.from(".growth-core", {
        scale: 0.72, opacity: 0, rotation: -18, duration: 1.1, ease: "power4.out",
        scrollTrigger: { trigger: ".growth-reactor", start: "top 80%", once: true },
      });
      loops.push(
        gsap.to(".orbit-a", { rotation: 360, duration: 18, repeat: -1, ease: "none" }),
        gsap.to(".orbit-b", { rotation: -360, duration: 26, repeat: -1, ease: "none" }),
        gsap.to(".growth-center", { scale: 1.06, repeat: -1, yoyo: true, duration: 2.1, ease: "sine.inOut" }),
        gsap.to(".signal-bar i", { scaleX: 0.35, transformOrigin: "left", repeat: -1, yoyo: true, duration: 1.1, stagger: { each: 0.12, from: "random" } }),
      );
      if (!visible) loops.forEach((loop) => loop.pause());
    }, section);

    // Mouse parallax on the engine.
    const reactor = section.querySelector<HTMLElement>(".growth-reactor")!;
    const xTo = gsap.quickTo(core, "x", { duration: 0.7, ease: "power3.out" });
    const yTo = gsap.quickTo(core, "y", { duration: 0.7, ease: "power3.out" });
    const rotateTo = gsap.quickTo(core, "rotation", { duration: 0.9, ease: "power3.out" });
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = reactor.getBoundingClientRect();
      const x = event.clientX - box.left - box.width / 2;
      const y = event.clientY - box.top - box.height / 2;
      xTo(x * 0.035); yTo(y * 0.04); rotateTo(x * 0.004);
    };
    const reset = () => { xTo(0); yTo(0); rotateTo(0); };

    // Keep the orbit labels upright by cancelling the ring + core rotation.
    const nodes = gsap.utils.toArray<HTMLElement>(".orbit-node", core);
    const keepUpright = () => {
      if (!visible) return;
      const coreRotation = Number(gsap.getProperty(core, "rotation"));
      nodes.forEach((node) => {
        const orbitRotation = Number(gsap.getProperty(node.parentElement!, "rotation"));
        gsap.set(node, { rotation: -(coreRotation + orbitRotation) });
      });
    };
    gsap.ticker.add(keepUpright);

    reactor.addEventListener("pointermove", move);
    reactor.addEventListener("pointerleave", reset);
    return () => {
      observer.disconnect();
      gsap.ticker.remove(keepUpright);
      reactor.removeEventListener("pointermove", move);
      reactor.removeEventListener("pointerleave", reset);
      media.revert();
      context.revert();
      gsap.set([core, ...nodes], { clearProps: "transform" });
    };
  }, []);

  return (
    <section ref={sectionRef} id="about" className="section section--white about-ed">
      <div className="wide">
        <h2 className="about-ed__statement" aria-label={STATEMENT}>
          {STATEMENT.split(" ").map((word, index) => (
            <Fragment key={index}>
              <span className="about-ed__mask" aria-hidden="true"><span className="about-ed__w">{word}</span></span>{" "}
            </Fragment>
          ))}
        </h2>

        <div className="about-ed__intro">
          <p className="about-ed__lead">
            DevMark is a Kathmandu-based studio combining web design, branding, and
            development to create fast digital experiences built for measurable growth.
          </p>

          <div className="about-ed__aside">
            <div className="about-ed__card">
              <Image src="/logo/Short_Dark_logo.png" alt="DevMark IT Studio" width={84} height={78} className="about-ed__card-logo" />
            </div>
            <p className="about-ed__words">
              <span>Strategy. Design.</span>
              <span>Engineering.</span>
            </p>
          </div>
        </div>

        <div className="growth-reactor" aria-label="DevMark growth engine">
          <div className="growth-core">
            <div className="orbit orbit-a"><span className="orbit-node node-web">WEB</span><span className="orbit-dot dot-one" /></div>
            <div className="orbit orbit-b"><span className="orbit-node node-ai">AI</span><span className="orbit-node node-brand">BRAND</span><span className="orbit-dot dot-two" /></div>
            <div className="growth-center"><small>DEVMARK</small><strong>GROWTH</strong><span>ENGINE / 01</span></div>
            <div className="core-line horizontal" /><div className="core-line vertical" />
          </div>
          <div className="reactor-caption"><span>LIVE SYSTEM</span><div className="signal-bar"><i /><i /><i /><i /><i /></div><b>98.7%</b></div>
        </div>
      </div>
    </section>
  );
}
