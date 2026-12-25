import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";

const easeOutExpo = [0.22, 1, 0.36, 1] as const;

const linkGroups = [
  {
    title: "Platform",
    links: [
      { label: "Home", to: "/" },
      { label: "Features", to: "/features" },
      { label: "About", to: "/about" },
      { label: "FAQ", to: "/faq" },
    ],
  },
  {
    title: "Access",
    links: [
      { label: "Login", to: "/login" },
      { label: "Reset Password", to: "/reset-password" },
      { label: "Contact", to: "/contact" },
    ],
  },
  {
    title: "Legal Drafts",
    links: [
      { label: "Privacy Policy", to: "/privacy" },
      { label: "Terms & Conditions", to: "/terms" },
    ],
  },
];

export function PublicFooter() {
  const year = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative overflow-hidden border-t bg-card/60">
      {/* Subtle architectural background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.35)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.35)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_80%_60%_at_50%_100%,#000_25%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/2 h-52 w-[620px] -translate-x-1/2 rounded-full bg-primary/15 blur-[100px]"
      />

      <div className="container relative z-10 pb-8 pt-14 sm:pt-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: easeOutExpo }}
          className="grid gap-10 lg:grid-cols-12"
        >
          {/* Brand Column */}
          <div className="space-y-5 lg:col-span-5">
            <Link
              to="/"
              className="group inline-flex items-center gap-2.5 rounded-full pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="PeopleDesk home"
            >
              <motion.span
                whileHover={{ rotate: -8, scale: 1.06 }}
                transition={{ type: "spring", stiffness: 420, damping: 22 }}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/25"
              >
                <Layers className="h-4 w-4" aria-hidden="true" />
              </motion.span>
              <span className="font-display text-xl font-bold tracking-tight text-foreground">
                PeopleDesk
              </span>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Integrated employee, attendance, leave, project, task,
              collaboration, payroll, and reporting platform with role-based
              access control.
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                asChild
                size="sm"
                className="group rounded-full px-4 shadow-md shadow-primary/15"
              >
                <Link to="/login">
                  Sign In
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full px-4"
              >
                <Link to="/contact">Contact Us</Link>
              </Button>
            </div>
          </div>

          {/* Link Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            {linkGroups.map((group) => (
              <div key={group.title} className="space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  {group.title}
                </h3>
                <ul className="space-y-2.5">
                  {group.links.map((item) => (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className="group inline-flex items-center gap-1 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span>{item.label}</span>
                        <ArrowUpRight
                          className="h-3 w-3 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Subtle Oversized Signature Wordmark */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none overflow-hidden py-6 text-center sm:py-8"
        >
          <p className="font-display text-5xl font-bold tracking-tighter text-foreground/[0.045] sm:text-7xl lg:text-8xl">
            PeopleDesk
          </p>
        </div>

        {/* Bottom Meta Bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t pt-6 sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-muted-foreground sm:justify-start">
            <p>&copy; {year} PeopleDesk. All rights reserved.</p>
            <Badge
              variant="outline"
              className="gap-1 px-2.5 py-0.5 text-[11px] font-normal"
            >
              <ShieldCheck
                className="h-3 w-3 text-success"
                aria-hidden="true"
              />
              Workforce &amp; Project Management
            </Badge>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={scrollToTop}
            className="rounded-full text-xs text-muted-foreground hover:text-foreground"
            aria-label="Scroll back to top"
          >
            Back to top
            <ArrowUp className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </footer>
  );
}
