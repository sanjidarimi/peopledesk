import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  Send,
  Server,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { contactFormSchema } from "@/lib/validation/contact";
import type { ContactFormValues } from "@/lib/validation/contact";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

type SubmissionStatus = "idle" | "submitting" | "success" | "error";

const easeOutExpo = [0.22, 1, 0.36, 1] as const;

/**
 * Contact submission backend status:
 * Inspected supabase/config.toml and supabase/functions/:
 * - send-event-email (verify_jwt = true, admin-only Mailgun event dispatch)
 * - send-deadline-reminders (internal scheduled reminder job)
 * - seed-admin (internal admin seed utility)
 *
 * No public contact-form Edge Function or database table exists in this repository.
 * Set this flag and wire a dedicated public endpoint (e.g. a rate-limited Supabase
 * Edge Function) before enabling live submission. Do NOT simulate successful delivery.
 */
const CONTACT_ENDPOINT_CONFIGURED = false;

const topicPresets = [
  "General Inquiry",
  "Platform Walkthrough",
  "Deployment Setup",
  "RBAC & Security",
];

const unverifiedDetails = [
  { icon: Mail, label: "Support Email", value: "Pending confirmation" },
  { icon: Phone, label: "Phone Number", value: "Pending confirmation" },
  { icon: MapPin, label: "Office Address", value: "Pending confirmation" },
  { icon: Clock, label: "Business Hours", value: "Pending confirmation" },
];

const endpointStatuses = [
  { name: "send-event-email", role: "Admin-only", tone: "secondary" as const },
  { name: "send-deadline-reminders", role: "Internal cron", tone: "secondary" as const },
  { name: "seed-admin", role: "Internal seed", tone: "secondary" as const },
  { name: "Public Contact Endpoint", role: "Not configured", tone: "destructive" as const },
];

export default function ContactPage() {
  useDocumentMeta({
    title: "Contact — PeopleDesk",
    description:
      "Get in touch with PeopleDesk using our validated inquiry form and view deployment status for contact delivery.",
  });

  const [status, setStatus] = useState<SubmissionStatus>("idle");
  const [feedbackMessage, setFeedbackMessage] = useState<string>("");

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
    },
  });

  const messageValue = form.watch("message") ?? "";
  const subjectValue = form.watch("subject") ?? "";

  const onSubmit = async (_values: ContactFormValues) => {
    setStatus("submitting");
    setFeedbackMessage("");

    if (!CONTACT_ENDPOINT_CONFIGURED) {
      setStatus("error");
      setFeedbackMessage(
        "Your message was validated, but it was not sent because a public contact submission endpoint is not configured in this deployment. Please check back once the backend integration is enabled.",
      );
      return;
    }

    // Future integration point: invoke a dedicated rate-limited public contact
    // Edge Function here and transition to "success" only after a confirmed 2xx response.
    setStatus("error");
    setFeedbackMessage("Unable to deliver your message right now. Please try again later.");
  };

  const isSubmitting = status === "submitting";

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip">
        {/* ================= HERO ================= */}
        <section className="relative overflow-hidden border-b bg-background">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.45)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.45)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,#000_55%,transparent_100%)]"
          />
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.07, 1], opacity: [0.3, 0.45, 0.3] }}
            transition={{ duration: 8.5, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -top-28 left-1/2 h-[340px] w-[620px] -translate-x-1/2 rounded-full bg-primary/20 blur-[110px]"
          />

          <div className="container relative py-16 text-center sm:py-24">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: easeOutExpo }}
              className="inline-flex items-center gap-2 rounded-full border bg-card/85 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Contact PeopleDesk</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: easeOutExpo }}
              className="mx-auto mt-6 max-w-3xl font-display text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
            >
              Let&apos;s{" "}
              <span className="bg-gradient-to-r from-primary via-info to-primary bg-clip-text text-transparent">
                start a conversation
              </span>{" "}
              about your workspace.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: easeOutExpo }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Have questions about capabilities, role-based access, or deployment?
              Explore the validated inquiry form and live delivery status below.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24, ease: easeOutExpo }}
              className="mt-8 flex flex-wrap items-center justify-center gap-2"
            >
              <Badge variant="secondary" className="gap-1.5 px-3 py-1 text-xs">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                Client-Side Validation Active
              </Badge>
              <Badge variant="outline" className="gap-1.5 px-3 py-1 text-xs">
                <ShieldAlert className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                Backend Delivery Pending
              </Badge>
            </motion.div>
          </div>
        </section>

        {/* ================= MAIN CONTENT ================= */}
        <section className="container py-16 sm:py-24">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Form Column */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: easeOutExpo }}
              className="lg:col-span-7"
            >
              <div className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-xl shadow-primary/5 sm:p-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-primary/10 blur-3xl"
                />

                <div className="relative z-10 space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                        <MessageSquareText className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h2 className="pt-2 font-display text-2xl font-bold text-foreground">
                        Send a Message
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        All fields are validated client-side before submission.
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[11px]">
                      Honest Mode
                    </Badge>
                  </div>

                  {!CONTACT_ENDPOINT_CONFIGURED && (
                    <Alert className="rounded-2xl border-dashed bg-muted/40">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      <AlertTitle>Contact delivery not yet configured</AlertTitle>
                      <AlertDescription>
                        Form validation is active, but no public backend submission
                        endpoint is connected yet. Messages will not be delivered or
                        stored until an approved submission service is configured.
                      </AlertDescription>
                    </Alert>
                  )}

                  <AnimatePresence mode="wait">
                    {status === "success" && feedbackMessage && (
                      <motion.div
                        key="success"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                      >
                        <Alert className="rounded-2xl">
                          <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                          <AlertTitle>Message sent</AlertTitle>
                          <AlertDescription>{feedbackMessage}</AlertDescription>
                        </Alert>
                      </motion.div>
                    )}

                    {status === "error" && feedbackMessage && (
                      <motion.div
                        key="error"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                      >
                        <Alert variant="destructive" role="alert" className="rounded-2xl">
                          <AlertCircle className="h-4 w-4" aria-hidden="true" />
                          <AlertTitle>Message not sent</AlertTitle>
                          <AlertDescription>{feedbackMessage}</AlertDescription>
                        </Alert>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Topic quick-fill chips */}
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      Quick topics
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {topicPresets.map((topic) => {
                        const selected = subjectValue === topic;
                        return (
                          <button
                            key={topic}
                            type="button"
                            onClick={() =>
                              form.setValue("subject", topic, {
                                shouldValidate: true,
                                shouldDirty: true,
                              })
                            }
                            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                              selected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground"
                            }`}
                          >
                            {topic}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Form {...form}>
                    <form
                      onSubmit={form.handleSubmit(onSubmit)}
                      className="space-y-5"
                      noValidate
                    >
                      <div className="grid gap-5 sm:grid-cols-2">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Name</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Your full name"
                                  autoComplete="name"
                                  disabled={isSubmitting}
                                  className="rounded-xl bg-background/80"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email</FormLabel>
                              <FormControl>
                                <Input
                                  type="email"
                                  placeholder="you@company.com"
                                  autoComplete="email"
                                  disabled={isSubmitting}
                                  className="rounded-xl bg-background/80"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="subject"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Subject</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="How can we help?"
                                disabled={isSubmitting}
                                className="rounded-xl bg-background/80"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem>
                            <div className="flex items-center justify-between">
                              <FormLabel>Message</FormLabel>
                              <span className="text-[11px] text-muted-foreground">
                                {messageValue.length}/2000
                              </span>
                            </div>
                            <FormControl>
                              <Textarea
                                placeholder="Share details about your question or team requirements..."
                                rows={6}
                                disabled={isSubmitting}
                                className="resize-y rounded-xl bg-background/80"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <Button
                          type="submit"
                          size="lg"
                          disabled={isSubmitting}
                          className="w-full rounded-full px-7 shadow-lg shadow-primary/20 sm:w-auto"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Submitting...
                            </>
                          ) : (
                            <>
                              <Send className="mr-2 h-4 w-4" />
                              Submit Message
                            </>
                          )}
                        </Button>
                        <p className="text-xs text-muted-foreground">
                          Validates locally · No silent mock delivery
                        </p>
                      </div>
                    </form>
                  </Form>
                </div>
              </div>
            </motion.div>

            {/* Info Column */}
            <div className="space-y-6 lg:col-span-5">
              {/* Unverified Details Bento */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08, ease: easeOutExpo }}
                className="rounded-3xl border bg-card p-6 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-bold text-foreground">
                      Company Details
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      No verified public contact info is stored in this repository.
                      Confirm before launch.
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-[10px]">
                    Confirmation Required
                  </Badge>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {unverifiedDetails.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border bg-background p-4 transition-colors hover:border-primary/30"
                    >
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                        <item.icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <p className="mt-3 text-xs font-semibold text-foreground">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Backend Integration Audit Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16, ease: easeOutExpo }}
                className="rounded-3xl border bg-card p-6 shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                    <Server className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Backend Integration Status
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Audited from <code className="font-mono">supabase/functions/</code>
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5">
                  {endpointStatuses.map((ep) => (
                    <div
                      key={ep.name}
                      className="flex items-center justify-between gap-2 rounded-xl border bg-background px-3.5 py-2.5"
                    >
                      <code className="truncate font-mono text-xs text-foreground">
                        {ep.name}
                      </code>
                      <Badge variant={ep.tone} className="shrink-0 text-[10px]">
                        {ep.role}
                      </Badge>
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  To enable live delivery, wire a dedicated, rate-limited public Edge
                  Function with server-side validation and spam protection.
                </p>
              </motion.div>

              {/* Self-Service Shortcuts */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.22, ease: easeOutExpo }}
                className="rounded-3xl border bg-card p-6 shadow-sm"
              >
                <h2 className="font-display text-base font-bold text-foreground">
                  Looking for quick answers?
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Browse verified platform details and common questions right away.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm" className="rounded-full">
                    <Link to="/faq">
                      Read FAQ
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="rounded-full">
                    <Link to="/features">
                      Explore Features
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
