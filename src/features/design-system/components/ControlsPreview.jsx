"use client";

import { useRef, useState } from "react";
import { Plus, Heart, Check } from "lucide-react";
import { toast } from "sonner";
import { PreviewSection } from "@/features/design-system/components/PreviewSection";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { SearchInput } from "@/components/shared/SearchInput";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { PREVIEW_FAMILY } from "@/mocks/designSystem";
import { EmptyState } from "@/components/shared/EmptyState";

export function ControlsPreview() {
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const matches = PREVIEW_FAMILY.filter((member) =>
    member.name.toLowerCase().includes(search.toLowerCase()),
  );

  function submitPreview(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const nextErrors = {};
    if (!String(data.get("name")).trim())
      nextErrors.name = "Enter a name for this preview.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.get("email"))))
      nextErrors.email = "Enter a valid email, such as amina@example.com.";
    setErrors(nextErrors);
    setSaved(false);
    if (Object.keys(nextErrors).length) {
      (nextErrors.name ? nameRef : emailRef).current?.focus();
      return;
    }
    setSaved(true);
    toast.success("Preview validated", {
      description: "No data was saved or sent.",
    });
  }

  return (
    <PreviewSection
      id="components"
      title="Small pieces. A shared language."
      description="Reusable controls with clear intent, comfortable touch targets, and visible interaction states."
    >
      <Card>
        <CardHeader>
          <CardTitle>
            <h3>Buttons</h3>
          </CardTitle>
          <CardDescription>
            Six purposeful variants, with consistent hover, active, focus,
            disabled, and loading states.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap gap-3">
            {[
              "primary",
              "secondary",
              "outline",
              "ghost",
              "destructive",
              "link",
            ].map((variant) => (
              <Button
                key={variant}
                variant={variant}
                onClick={() =>
                  toast(
                    `${variant.charAt(0).toUpperCase() + variant.slice(1)} button`,
                    { description: "This is a design system demonstration." },
                  )
                }
              >
                {variant.charAt(0).toUpperCase() + variant.slice(1)}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => toast("A new memory would begin here.")}>
              <Plus aria-hidden="true" className="size-5" />
              With an icon
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Favorite sample"
              onClick={() => toast("Sample favorited")}
            >
              <Heart aria-hidden="true" className="size-5" />
            </Button>
            <Button disabled>Unavailable</Button>
            <Button loading={loading}>
              {loading ? "Loading preview" : "Loading state"}
            </Button>
            <Button variant="outline" onClick={() => setLoading(!loading)}>
              {loading ? "Stop loading demo" : "Show loading demo"}
            </Button>
          </div>
        </CardContent>
      </Card>
      <div className="grid min-w-0 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              <h3>Thoughtful forms</h3>
            </CardTitle>
            <CardDescription>
              Try submitting an empty form to see validation. Nothing leaves
              this preview.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitPreview} noValidate className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="preview-name">
                  Display name <span aria-hidden="true">*</span>
                </Label>
                <Input
                  ref={nameRef}
                  id="preview-name"
                  name="name"
                  autoComplete="off"
                  placeholder="Amina Rahman"
                  required
                  aria-invalid={!!errors.name}
                  aria-describedby={
                    errors.name ? "preview-name-error" : undefined
                  }
                />
                {errors.name && (
                  <p id="preview-name-error" className="text-nav text-danger">
                    {errors.name}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="preview-email">
                  Email <span aria-hidden="true">*</span>
                </Label>
                <Input
                  ref={emailRef}
                  id="preview-email"
                  name="email"
                  type="email"
                  autoComplete="off"
                  placeholder="amina@example.com"
                  required
                  aria-invalid={!!errors.email}
                  aria-describedby={
                    errors.email ? "preview-email-error" : "preview-email-help"
                  }
                />
                {errors.email ? (
                  <p id="preview-email-error" className="text-nav text-danger">
                    {errors.email}
                  </p>
                ) : (
                  <p
                    id="preview-email-help"
                    className="text-caption text-muted-foreground"
                  >
                    Use a fictional example.com address.
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="preview-language">Preferred language</Label>
                <Select defaultValue="en" name="language">
                  <SelectTrigger id="preview-language" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="bn">
                      <span lang="bn">বাংলা</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="preview-note">A family note</Label>
                <Textarea
                  id="preview-note"
                  name="note"
                  rows={3}
                  placeholder="A little story worth keeping…"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="preview-disabled">
                  Member ID · unavailable
                </Label>
                <Input
                  id="preview-disabled"
                  disabled
                  value="Assigned later"
                  readOnly
                />
              </div>
              <label className="control-label">
                <Checkbox name="fictional" defaultChecked />
                <span>This is fictional preview data.</span>
              </label>
              <Button type="submit">Validate preview</Button>
              {saved && (
                <p
                  role="status"
                  className="flex items-center gap-2 text-success"
                >
                  <Check aria-hidden="true" className="size-5" />
                  Valid preview. No data saved.
                </p>
              )}
            </form>
          </CardContent>
        </Card>
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>
                <h3>Choice & preference</h3>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <fieldset>
                <legend className="mb-2 text-nav font-medium">
                  Sample visibility
                </legend>
                <RadioGroup
                  defaultValue="family"
                  aria-label="Sample visibility"
                >
                  <label className="control-label">
                    <RadioGroupItem value="family" />
                    <span>Family only</span>
                  </label>
                  <label className="control-label">
                    <RadioGroupItem value="private" />
                    <span>Only me</span>
                  </label>
                  <label className="control-label text-muted-foreground">
                    <RadioGroupItem value="public" disabled />
                    <span>Public · unavailable</span>
                  </label>
                </RadioGroup>
              </fieldset>
              <div className="flex min-h-11 items-center justify-between gap-4">
                <Label htmlFor="preview-switch">Preview reminders</Label>
                <Switch
                  id="preview-switch"
                  checked={notifications}
                  onCheckedChange={setNotifications}
                />
              </div>
              <p
                className="text-caption text-muted-foreground"
                aria-live="polite"
              >
                Reminders are {notifications ? "on" : "off"} in this preview.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>
                <h3>People, with a little context</h3>
              </CardTitle>
              <CardDescription>
                Search these three fictional family members.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <SearchInput
                label="Search fictional members"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onClear={() => setSearch("")}
                placeholder="Search family members"
              />
              <p
                aria-live="polite"
                className="text-caption text-muted-foreground"
              >
                {matches.length} {matches.length === 1 ? "member" : "members"}
              </p>
              {matches.map((member) => (
                <div
                  key={member.name}
                  className="flex items-start gap-3 border-t pt-4"
                >
                  <Avatar className="size-11" aria-hidden="true">
                    <AvatarFallback className="bg-primary-soft text-primary">
                      {member.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="font-semibold">{member.name}</p>
                    <p className="text-caption text-muted-foreground">
                      {member.role}
                    </p>
                    <p className="mt-2 text-nav">{member.note}</p>
                  </div>
                </div>
              ))}
              {!matches.length && (
                <EmptyState
                  title="No matching members"
                  description="Try Amina, Rafi, or Nila."
                />
              )}
            </CardContent>
          </Card>
          <div className="flex flex-wrap gap-3">
            <Badge>Family circle</Badge>
            <Badge variant="secondary">Draft</Badge>
            <Badge variant="outline">Fictional sample</Badge>
            <Badge variant="destructive">Needs attention</Badge>
          </div>
        </div>
      </div>
    </PreviewSection>
  );
}
