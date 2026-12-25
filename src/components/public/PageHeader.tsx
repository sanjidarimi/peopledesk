import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  align?: "left" | "center";
  children?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  align = "center",
  children,
  className,
}: PageHeaderProps) {
  const isCentered = align === "center";

  return (
    <section className={cn("border-b bg-card/60", className)}>
      <div
        className={cn(
          "container py-14 sm:py-20",
          isCentered && "flex flex-col items-center text-center",
        )}
      >
        {eyebrow && (
          <Badge variant="secondary" className="mb-4 font-medium">
            {eyebrow}
          </Badge>
        )}
        <h1 className="max-w-3xl font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          {description}
        </p>
        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
  );
}
