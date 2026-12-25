import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CTASectionProps {
  title?: string;
  description?: string;
  primaryLabel?: string;
  primaryTo?: string;
  secondaryLabel?: string;
  secondaryTo?: string;
  className?: string;
}

export function CTASection({
  title = "Ready to organize your workforce and projects in one place?",
  description = "Sign in to your PeopleDesk workspace or reach out to learn how the platform fits your team.",
  primaryLabel = "Sign In",
  primaryTo = "/login",
  secondaryLabel = "Contact Us",
  secondaryTo = "/contact",
  className,
}: CTASectionProps) {
  return (
    <section className={cn("py-16 sm:py-20", className)}>
      <div className="container">
        <div className="rounded-xl border bg-card px-6 py-12 text-center shadow-sm sm:px-12 sm:py-16">
          <h2 className="mx-auto max-w-2xl font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-muted-foreground">
            {description}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link to={primaryTo}>
                {primaryLabel}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to={secondaryTo}>{secondaryLabel}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
