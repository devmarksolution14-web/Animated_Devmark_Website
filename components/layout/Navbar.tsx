"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";

import Button from "@/components/ui/Button";
import { navLinks } from "@/constants/navigation";

// Desktop layout (editorial style): the logo hugs the left edge, the section
// links sit in stacked columns, and Contact is pinned to the right edge.
// "Home" is left to the logo, which already links to the top of the page.
const sectionLinks = navLinks.filter((link) => link.href !== "/" && link.href !== "/#contact");
const contactLink = navLinks.find((link) => link.href === "/#contact");

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 40);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header className={`navbar${scrolled || isOpen ? " is-scrolled" : ""}`}>
      <div className="navbar__row">
        <Link href="/" className="brand" aria-label="DevMark IT Studio Home">
          <Image
            src="/logo/DevLogo_white01.svg"
            alt="DevMark IT Studio"
            width={524}
            height={410}
            priority
            className="brand-logo"
          />
        </Link>

        <nav className="nav-links" aria-label="Main">
          {sectionLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>

        {contactLink && (
          <Link href={contactLink.href} className="nav-contact">
            {contactLink.label}
          </Link>
        )}

        <button
          className="mobile-toggle"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle Menu"
          aria-expanded={isOpen}
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {isOpen && (
        <nav className="mobile-nav" aria-label="Mobile">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setIsOpen(false)}>
              {link.label}
            </Link>
          ))}
          <Button href="#contact" variant="primary" className="button--compact">
            Get Started
          </Button>
        </nav>
      )}
    </header>
  );
}
