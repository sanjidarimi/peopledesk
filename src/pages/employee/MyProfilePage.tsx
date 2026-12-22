import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2, Save, UserCircle } from "lucide-react";
import { useMyEmployeeRecord, useUpdateMyProfile } from "@/hooks/useEmployees";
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
  const { data: employee, isLoading, isError, error } = useMyEmployeeRecord();
  const updateMyProfile = useUpdateMyProfile();

  const form = useForm<MyProfileFormValues>({
    resolver: zodResolver(myProfileSchema),
    defaultValues: DEFAULT_VALUES,
  });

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
                      <FormLabel>Profile Image URL</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://..."
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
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
    </div>
  );
}
