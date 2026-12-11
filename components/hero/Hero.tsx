"use client";

import Button from "@/components/ui/Button";
import HeroMotion from "./HeroMotion";

export default function Hero() {
  return (
    <section className="growth-hero" id="home">
      <HeroMotion />
      <div className="wide growth-shell">
        <div className="growth-copy">
          <h1 className="growth-title">
            <span className="growth-line"><span className="growth-word">DEVMARK STUDIO</span></span>
          </h1>
          <p className="growth-kicker">Digital growth studio - Kathmandu &amp; beyond</p>
          <p className="growth-lead">Websites, intelligent automation, and creative campaigns - built as one connected growth system.</p>
          <div className="growth-actions">
            <Button href="#contact" variant="primary">Start a project</Button>
            <a href="#portfolio" className="growth-secondary"><span className="growth-secondary__label">Explore our work</span> <span className="growth-secondary__arrow">↓</span></a>
          </div>
        </div>
      </div>
      <a href="#about" className="growth-scroll" aria-label="Scroll to the next section">↓</a>
    </section>
  );
}
