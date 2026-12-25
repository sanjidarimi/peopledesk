import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldAlert,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { PageHeader } from "@/components/public/PageHeader";
import { contactFormSchema } from "@/lib/validation/contact";
import type { ContactFormValues } from "@/lib/validation/contact";
import { useDocumentMeta } from "@/hooks/useDocumentMeta";

type SubmissionStatus = "idle" | "submitting" | "success" | "error";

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

const unverifiedDetails = [
  {
    icon: Mail,
    label: "Support Email",
    value: "Pending confirmation",
  },
  {
    icon: Phone,
    label: "Phone Number",
    value: "Pending confirmation",
  },
  {
    icon: MapPin,
    label: "Office Address",
    value: "Pending confirmation",
  },
  {
    icon: Clock,
    label: "Business Hours",
    value: "Pending confirmation",
  },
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
    <div className="animate-fade-in">
      <PageHeader
        eyebrow="Contact"
        title="Get in touch with PeopleDesk"
        description="Have questions about platform capabilities, role-based access, or deployment? Use the validated inquiry form below."
      />

      <section className="container py-16 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Form Column */}
          <div className="lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle className="font-display text-2xl">
                  Send a Message
                </CardTitle>
                <CardDescription>
                  All fields are validated client-side before submission.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {!CONTACT_ENDPOINT_CONFIGURED && (
                  <Alert>
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    <AlertTitle>Contact delivery not yet configured</AlertTitle>
                    <AlertDescription>
                      Form validation is active, but no public backend submission
                      endpoint is connected yet. Messages will not be delivered or
                      stored until an approved submission service is configured.
                    </AlertDescription>
                  </Alert>
                )}

                {status === "success" && feedbackMessage && (
                  <Alert>
                    <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                    <AlertTitle>Message sent</AlertTitle>
                    <AlertDescription>{feedbackMessage}</AlertDescription>
                  </Alert>
                )}

                {status === "error" && feedbackMessage && (
                  <Alert variant="destructive" role="alert">
                    <AlertCircle className="h-4 w-4" aria-hidden="true" />
                    <AlertTitle>Message not sent</AlertTitle>
                    <AlertDescription>{feedbackMessage}</AlertDescription>
                  </Alert>
                )}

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
                          <FormLabel>Message</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Share details about your question or team requirements..."
                              rows={6}
                              disabled={isSubmitting}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto">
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
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>

          {/* Info Column */}
          <div className="space-y-6 lg:col-span-5">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="font-display text-xl">
                    Company Contact Details
                  </CardTitle>
                  <Badge variant="outline" className="text-[11px]">
                    Confirmation Required
                  </Badge>
                </div>
                <CardDescription>
                  No verified public contact address is stored in this repository.
                  Confirm the details below before launching publicly.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {unverifiedDetails.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-start gap-3 rounded-lg border bg-background p-3.5"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
                      <item.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        {item.label}
                      </p>
                      <p className="text-sm text-muted-foreground">{item.value}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-display text-lg">
                  Required Backend Integration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <p>
                  Existing Edge Functions (
                  <code className="rounded bg-muted px-1 py-0.5 text-xs">
                    send-event-email
                  </code>
                  ,{" "}
                  <code className="rounded bg-muted px-1 py-0.5 text-xs">
                    send-deadline-reminders
                  </code>
                  , and{" "}
                  <code className="rounded bg-muted px-1 py-0.5 text-xs">
                    seed-admin
                  </code>
                  ) are internal and cannot accept public contact submissions.
                </p>
                <p>
                  To enable live delivery, configure a dedicated, rate-limited public
                  endpoint (such as a Supabase Edge Function backed by Mailgun or
                  another approved email provider) with server-side validation and
                  spam protection.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
