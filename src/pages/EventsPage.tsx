import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useEmployees } from "@/hooks/useEmployees";
import {
  useCreateEvent,
  useDeleteEvent,
  useEvents,
  useUpdateEvent,
} from "@/hooks/useEvents";
import type { Event } from "@/hooks/useEvents";
import { eventFormSchema } from "@/lib/validation/event";
import type { EventFormValues } from "@/lib/validation/event";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertCircle,
  Eye,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

function getEmptyEventValues(): EventFormValues {
  return {
    title: "",
    description: "",
    event_date: "",
    send_to_all: true,
    recipients: [],
  };
}

function toDateTimeLocal(isoDate: string | null): string {
  if (!isoDate) return "";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  return format(parsed, "yyyy-MM-dd'T'HH:mm");
}

function formatPreviewDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return format(parsed, "PPP 'at' p");
}

export default function EventsPage() {
  const qc = useQueryClient();
  const { data: employees } = useEmployees();
  const { data: events, isLoading, isError, error } = useEvents();
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();
  const deleteEvent = useDeleteEvent();

  const [formOpen, setFormOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: getEmptyEventValues(),
  });

  const watchedTitle = form.watch("title");
  const watchedDescription = form.watch("description");
  const watchedEventDate = form.watch("event_date");
  const watchedSendToAll = form.watch("send_to_all");
  const watchedRecipients = form.watch("recipients");

  const closeForm = () => {
    setFormOpen(false);
    setEditingEvent(null);
    form.reset(getEmptyEventValues());
  };

  const openCreate = () => {
    setEditingEvent(null);
    form.reset(getEmptyEventValues());
    setFormOpen(true);
  };

  const openEdit = (event: Event) => {
    setEditingEvent(event);
    form.reset({
      title: event.title,
      description: event.description ?? "",
      event_date: toDateTimeLocal(event.event_date),
      send_to_all: event.send_to_all ?? false,
      recipients: event.recipients ?? [],
    });
    setFormOpen(true);
  };

  const onSubmit = async (values: EventFormValues) => {
    const payload = {
      title: values.title.trim(),
      description: values.description?.trim() || null,
      event_date: values.event_date ? new Date(values.event_date).toISOString() : null,
      send_to_all: values.send_to_all,
      recipients: values.send_to_all ? [] : values.recipients,
    };

    try {
      if (editingEvent) {
        await updateEvent.mutateAsync({ id: editingEvent.id, ...payload });
      } else {
        await createEvent.mutateAsync(payload);
      }
      closeForm();
    } catch {
      // Error toast is handled by the mutation hook.
    }
  };

  const sendEmails = async (eventId: string) => {
    setSendingId(eventId);
    try {
      const { error: fnError } = await supabase.functions.invoke("send-event-email", {
        body: { event_id: eventId },
      });
      if (fnError) throw fnError;
      qc.invalidateQueries({ queryKey: ["events"] });
      toast.success("Emails sent successfully!");
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to send emails. Make sure Mailgun is configured.";
      toast.error(message);
    } finally {
      setSendingId(null);
    }
  };

  const toggleRecipient = (id: string, current: string[], onChange: (next: string[]) => void) => {
    if (current.includes(id)) {
      onChange(current.filter((r) => r !== id));
    } else {
      onChange([...current, id]);
    }
  };

  const isSaving = createEvent.isPending || updateEvent.isPending;
  const previewDateLabel = formatPreviewDate(watchedEventDate);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Events &amp; Emails</h1>
          <p className="text-muted-foreground mt-1">
            Create announcements and send emails to your team
          </p>
        </div>
        <Dialog
          open={formOpen}
          onOpenChange={(open) => {
            if (!open) {
              closeForm();
            } else {
              setFormOpen(true);
            }
          }}
        >
          <DialogTrigger asChild>
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" /> Create Event
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display">
                {editingEvent ? "Edit Event" : "Create Event"}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-2">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Monthly All-Hands Meeting" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Share event details or announcement message..."
                          rows={4}
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="event_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Event Date</FormLabel>
                      <FormControl>
                        <Input
                          type="datetime-local"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="send_to_all"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2 space-y-0">
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={(checked) => {
                            field.onChange(checked);
                            if (checked) {
                              form.clearErrors("recipients");
                            }
                          }}
                        />
                      </FormControl>
                      <FormLabel className="font-normal cursor-pointer">
                        Send to all employees
                      </FormLabel>
                    </FormItem>
                  )}
                />

                {!watchedSendToAll && (
                  <FormField
                    control={form.control}
                    name="recipients"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Recipients *</FormLabel>
                        <div className="space-y-2 max-h-40 overflow-y-auto border rounded-lg p-3">
                          {employees && employees.length > 0 ? (
                            employees.map((emp) => (
                              <div key={emp.id} className="flex items-center gap-2">
                                <Checkbox
                                  id={`recipient-${emp.id}`}
                                  checked={field.value.includes(emp.id)}
                                  onCheckedChange={() =>
                                    toggleRecipient(emp.id, field.value, field.onChange)
                                  }
                                />
                                <label
                                  htmlFor={`recipient-${emp.id}`}
                                  className="text-sm cursor-pointer"
                                >
                                  {emp.full_name}
                                </label>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              No employees available.
                            </p>
                          )}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <div className="flex gap-2 pt-2">
                  <Button type="submit" disabled={isSaving} className="flex-1">
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {editingEvent ? "Save Changes" : "Create Event"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPreviewOpen(true)}
                    disabled={!watchedTitle.trim()}
                  >
                    <Eye className="mr-2 h-4 w-4" /> Preview
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Email Preview */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">Email Preview</DialogTitle>
          </DialogHeader>
          <div className="bg-muted/50 rounded-lg p-6 space-y-3 text-sm">
            <p>
              <strong>Subject:</strong> {watchedTitle}
            </p>
            <hr className="border-border" />
            <p className="whitespace-pre-line">
              {watchedDescription || "No description provided."}
            </p>
            {previewDateLabel && (
              <p className="text-muted-foreground">Date: {previewDateLabel}</p>
            )}
            <p className="text-muted-foreground">
              Recipients:{" "}
              {watchedSendToAll
                ? "All employees (sent via BCC)"
                : `${watchedRecipients.length} selected (sent via BCC)`}
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Error State */}
      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load events</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "An unexpected error occurred."}
          </AlertDescription>
        </Alert>
      )}

      {/* Events List */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-44 w-full rounded-xl" />
          ))
        ) : events && events.length > 0 ? (
          events.map((event) => (
            <Card key={event.id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="font-display text-base leading-snug">
                    {event.title}
                  </CardTitle>
                  <Badge
                    variant={event.email_sent ? "default" : "secondary"}
                    className="shrink-0"
                  >
                    {event.email_sent ? "Sent" : "Draft"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {event.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {event.description}
                  </p>
                )}
                {event.event_date && (
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(event.event_date), "MMM d, yyyy 'at' h:mm a")}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {event.send_to_all
                    ? "Recipients: All employees"
                    : `Recipients: ${event.recipients?.length ?? 0} selected`}
                </p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => sendEmails(event.id)}
                    disabled={(event.email_sent ?? false) || sendingId === event.id}
                  >
                    {sendingId === event.id ? (
                      <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                    ) : (
                      <Send className="mr-1 h-3 w-3" />
                    )}
                    Send Email
                  </Button>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(event)}
                      aria-label={`Edit ${event.title}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${event.title}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete event?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete{" "}
                            <span className="font-medium text-foreground">
                              {event.title}
                            </span>
                            .
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => deleteEvent.mutate(event.id)}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            <Mail className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No events yet. Create your first event!</p>
          </div>
        )}
      </div>
    </div>
  );
}
