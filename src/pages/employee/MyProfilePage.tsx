import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Download, FileText, Loader2, Save, Upload, UserCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import {
  DOCUMENT_TYPE_LABELS,
  useEmployeeDocuments,
} from "@/hooks/useEmployeeDocuments";
import type { EmployeeDocumentType } from "@/hooks/useEmployeeDocuments";
import { useMyEmployeeRecord, useUpdateMyProfile } from "@/hooks/useEmployees";
import { createSignedFileUrl, formatFileSize, uploadAvatar } from "@/lib/storage";
import { myProfileSchema } from "@/lib/validation/employee";
import type { MyProfileFormValues } from "@/lib/validation/employee";
import { formatDate, getInitials } from "@/lib/format";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

function emptyToNull(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

const DEFAULT_VALUES: MyProfileFormValues = {
  phone: "",
  address: "",
  emergency_contact: "",
  date_of_birth: "",
  profile_image_url: "",
  github_link: "",
  linkedin_link: "",
  discord_username: "",
  facebook_profile: "",
};

export default function MyProfilePage() {
  const { user } = useAuth();
  const { data: employee, isLoading, isError, error } = useMyEmployeeRecord();
  const { data: sharedDocuments = [] } = useEmployeeDocuments(employee?.id);
  const updateMyProfile = useUpdateMyProfile();
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);

  const form = useForm<MyProfileFormValues>({
    resolver: zodResolver(myProfileSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user?.id) return;

    setUploadingAvatar(true);
    try {
      const publicUrl = await uploadAvatar(user.id, file);
      form.setValue("profile_image_url", publicUrl, {
        shouldDirty: true,
        shouldValidate: true,
      });
      toast.success("Avatar uploaded. Save profile to apply.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload avatar.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  useEffect(() => {
    if (!employee) return;
    form.reset({
      phone: employee.phone ?? "",
      address: employee.address ?? "",
      emergency_contact: employee.emergency_contact ?? "",
      date_of_birth: employee.date_of_birth ?? "",
      profile_image_url: employee.profile_image_url ?? "",
      github_link: employee.github_link ?? "",
      linkedin_link: employee.linkedin_link ?? "",
      discord_username: employee.discord_username ?? "",
      facebook_profile: employee.facebook_profile ?? "",
    });
  }, [employee, form]);

  const onSubmit = (values: MyProfileFormValues) => {
    updateMyProfile.mutate({
      p_phone: emptyToNull(values.phone),
      p_address: emptyToNull(values.address),
      p_emergency_contact: emptyToNull(values.emergency_contact),
      p_date_of_birth: emptyToNull(values.date_of_birth),
      p_profile_image_url: emptyToNull(values.profile_image_url),
      p_github_link: emptyToNull(values.github_link),
      p_linkedin_link: emptyToNull(values.linkedin_link),
      p_discord_username: emptyToNull(values.discord_username),
      p_facebook_profile: emptyToNull(values.facebook_profile),
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-96 w-full lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Failed to load profile</AlertTitle>
        <AlertDescription>
          {error instanceof Error ? error.message : "An unexpected error occurred."}
        </AlertDescription>
      </Alert>
    );
  }

  if (!employee) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold">My Profile</h1>
          <p className="text-muted-foreground mt-1">
            View and manage your personal information
          </p>
        </div>
        <Card className="max-w-lg">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2 text-lg">
              <UserCircle className="h-5 w-5 text-muted-foreground" />
              No linked employee record
            </CardTitle>
            <CardDescription>
              Your login account is not currently linked to an employee HR profile.
              Please contact an administrator if you expect to have one.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">My Profile</h1>
        <p className="text-muted-foreground mt-1">
          View your employment details and update your personal contact information
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Read-only HR summary */}
        <Card className="h-fit">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-2">
              <Avatar className="h-20 w-20">
                <AvatarImage src={employee.profile_image_url ?? undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-xl">
                  {getInitials(employee.full_name)}
                </AvatarFallback>
              </Avatar>
            </div>
            <CardTitle className="font-display text-xl">{employee.full_name}</CardTitle>
            <CardDescription>{employee.role}</CardDescription>
            <div className="flex justify-center flex-wrap gap-1.5 pt-2">
              <Badge variant="default" className="capitalize">
                {employee.employee_type}
              </Badge>
              <Badge variant="secondary" className="capitalize">
                {employee.status.replace("_", " ")}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Email</span>
              <span className="truncate font-medium">{employee.email}</span>
            </div>
            {employee.employee_code && (
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Employee Code</span>
                <span className="font-medium">{employee.employee_code}</span>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Join Date</span>
              <span className="font-medium">{formatDate(employee.join_date)}</span>
            </div>
            <p className="text-xs text-muted-foreground pt-2 border-t">
              Employment fields (role, type, status, join date) can only be updated by
              an administrator.
            </p>
          </CardContent>
        </Card>

        {/* Editable allow-listed personal fields */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-display">Personal &amp; Social Information</CardTitle>
            <CardDescription>
              Keep your contact details and profile links up to date
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input placeholder="+880..." {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="date_of_birth"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date of Birth</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Street, city, postal code"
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
                  name="emergency_contact"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Emergency Contact</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Name & phone number"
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
                  name="profile_image_url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Profile Image</FormLabel>
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <FormControl>
                          <Input
                            placeholder="https://..."
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <label className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border border-input bg-background px-3 py-2 text-xs font-medium hover:bg-accent">
                          {uploadingAvatar ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          Upload Image
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            disabled={uploadingAvatar}
                            onChange={(e) => void handleAvatarUpload(e)}
                          />
                        </label>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        PNG, JPG, or WEBP up to 2 MB.
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="github_link"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>GitHub</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="https://github.com/..."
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
                    name="linkedin_link"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>LinkedIn</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="https://linkedin.com/in/..."
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="discord_username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Discord Username</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="username"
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
                    name="facebook_profile"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Facebook Profile</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="https://facebook.com/..."
                            {...field}
                            value={field.value ?? ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={updateMyProfile.isPending}>
                    {updateMyProfile.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="mr-2 h-4 w-4" />
                    )}
                    Save Changes
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>

      {/* Shared HR Documents (read-only) */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" /> My Documents
          </CardTitle>
          <CardDescription>
            Official HR documents shared with you by your administrator
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sharedDocuments.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No documents have been shared with you yet.
            </p>
          ) : (
            <div className="space-y-2">
              {sharedDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium">{doc.title}</p>
                      <Badge variant="outline" className="text-[10px]">
                        {DOCUMENT_TYPE_LABELS[doc.doc_type as EmployeeDocumentType] ?? doc.doc_type}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {formatFileSize(doc.file_size)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0 gap-1.5"
                    disabled={downloadingDocId === doc.id}
                    onClick={async () => {
                      setDownloadingDocId(doc.id);
                      try {
                        const url = await createSignedFileUrl(
                          "employee-documents",
                          doc.storage_path,
                          300,
                        );
                        window.open(url, "_blank", "noopener,noreferrer");
                      } catch (err) {
                        toast.error(
                          err instanceof Error
                            ? err.message
                            : "Failed to download document.",
                        );
                      } finally {
                        setDownloadingDocId(null);
                      }
                    }}
                  >
                    {downloadingDocId === doc.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    Download
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
