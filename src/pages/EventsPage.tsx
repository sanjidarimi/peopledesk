import { useState } from "react";
import { useEmployees } from "@/hooks/useEmployees";
import { useEvents, useCreateEvent } from "@/hooks/useEvents";
import type { EventInsert } from "@/hooks/useEvents";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Mail, Send, Eye } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export default function EventsPage() {
  const { data: employees } = useEmployees();
  const { data: events, isLoading } = useEvents();
  const createEvent = useCreateEvent();

  const [formOpen, setFormOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [sendToAll, setSendToAll] = useState(true);
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);

  const handleCreate = () => {
    if (!title) return;
    createEvent.mutate(
      {
        title,
        description,
        event_date: eventDate || null,
        send_to_all: sendToAll,
        recipients: sendToAll ? [] : selectedRecipients,
      },
      {
        onSuccess: () => {
          setFormOpen(false);
          setTitle("");
          setDescription("");
          setEventDate("");
          setSendToAll(true);
          setSelectedRecipients([]);
        },
      }
    );
  };

  const sendEmails = async (eventId: string) => {
    try {
      const { error } = await supabase.functions.invoke("send-event-email", {
        body: { event_id: eventId },
      });
      if (error) throw error;
      toast.success("Emails sent successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to send emails. Make sure Mailgun is configured.");
    }
  };

  const toggleRecipient = (id: string) => {
    setSelectedRecipients((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Events & Emails</h1>
          <p className="text-muted-foreground mt-1">Create announcements and send emails to your team</p>
        </div>
        <Dialog open={formOpen} onOpenChange={setFormOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Create Event</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">Create Event</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Title *</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
              </div>
              <div className="space-y-2">
                <Label>Event Date</Label>
                <Input type="datetime-local" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={sendToAll} onCheckedChange={setSendToAll} />
                <Label>Send to all employees</Label>
              </div>
              {!sendToAll && employees && (
                <div className="space-y-2 max-h-40 overflow-y-auto border rounded-lg p-3">
                  {employees.map((emp) => (
                    <div key={emp.id} className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedRecipients.includes(emp.id)}
                        onCheckedChange={() => toggleRecipient(emp.id)}
                      />
                      <span className="text-sm">{emp.full_name}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <Button onClick={handleCreate} disabled={!title || createEvent.isPending} className="flex-1">
                  Create Event
                </Button>
                <Button variant="outline" onClick={() => setPreviewOpen(true)} disabled={!title}>
                  <Eye className="mr-2 h-4 w-4" /> Preview
                </Button>
              </div>
            </div>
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
            <p><strong>Subject:</strong> {title}</p>
            <hr className="border-border" />
            <p>{description || "No description provided."}</p>
            {eventDate && <p className="text-muted-foreground">Date: {format(new Date(eventDate), "PPP 'at' p")}</p>}
            <p className="text-muted-foreground">
              Recipients: {sendToAll ? "All employees" : `${selectedRecipients.length} selected`}
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Events List */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events?.map((event) => (
          <Card key={event.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <CardTitle className="font-display text-base">{event.title}</CardTitle>
                <Badge variant={event.email_sent ? "default" : "secondary"}>
                  {event.email_sent ? "Sent" : "Draft"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {event.description && (
                <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>
              )}
              {event.event_date && (
                <p className="text-xs text-muted-foreground">
                  {format(new Date(event.event_date), "MMM d, yyyy 'at' h:mm a")}
                </p>
              )}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => sendEmails(event.id)}
                  disabled={event.email_sent ?? false}
                >
                  <Send className="mr-1 h-3 w-3" /> Send Email
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {events?.length === 0 && (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            <Mail className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No events yet. Create your first event!</p>
          </div>
        )}
      </div>
    </div>
  );
}
