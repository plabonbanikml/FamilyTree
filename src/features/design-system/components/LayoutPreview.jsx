"use client";

import { useState } from "react";
import { Network, FolderHeart, CalendarDays, ShieldCheck } from "lucide-react";
import { PreviewSection } from "@/features/design-system/components/PreviewSection";
import { AppShell } from "@/components/layout/AppShell";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { PREVIEW_FAMILY, BENGALI_SAMPLE } from "@/mocks/designSystem";

export function LayoutPreview() {
  const [fullWidth, setFullWidth] = useState(false);
  return (
    <PreviewSection
      id="layouts"
      title="A home for every part of family life"
      description="Three reusable foundations. These are layout previews; unfinished destinations are disabled and labeled."
    >
      <Tabs defaultValue="application">
        <TabsList
          aria-label="Layout preview"
          className="mb-4 h-auto max-w-full flex-wrap"
        >
          <TabsTrigger value="application">Application</TabsTrigger>
          <TabsTrigger value="public">Public</TabsTrigger>
          <TabsTrigger value="authentication">Authentication</TabsTrigger>
        </TabsList>
        <TabsContent value="application" className="min-w-0 space-y-4">
          <div className="flex min-h-11 flex-wrap items-center gap-3">
            <Switch
              id="full-width-preview"
              checked={fullWidth}
              onCheckedChange={setFullWidth}
            />
            <Label htmlFor="full-width-preview">Allow full-width content</Label>
          </div>
          <AppShell
            preview
            title="Application layout preview"
            fullWidth={fullWidth}
          >
            <div className="space-y-6">
              <div>
                <Badge variant="outline">Layout preview</Badge>
                <h3 className="mt-4 text-page font-bold">
                  A little closer, every day.
                </h3>
                <p className="mt-2 text-muted-foreground">
                  A family overview with room for the things that matter.
                </p>
              </div>
              <div className="grid gap-4 xl:grid-cols-2">
                <Card className="xl:col-span-2">
                  <CardHeader>
                    <CardTitle>
                      <h4>The Rahman family</h4>
                    </CardTitle>
                    <CardDescription>A fictional family circle</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-4">
                      {PREVIEW_FAMILY.map((member) => (
                        <div
                          key={member.name}
                          className="flex items-center gap-2"
                        >
                          <Avatar aria-hidden="true">
                            <AvatarFallback className="bg-primary-soft text-primary">
                              {member.initials}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-nav">
                            {member.name.split(" ")[0]}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p lang="bn" className="mt-6 text-muted-foreground">
                      {BENGALI_SAMPLE}
                    </p>
                  </CardContent>
                </Card>
                {[
                  {
                    icon: Network,
                    title: "Connected roots",
                    text: "Space for a future family tree.",
                  },
                  {
                    icon: FolderHeart,
                    title: "Shared memories",
                    text: "A place for the moments you keep.",
                  },
                  {
                    icon: CalendarDays,
                    title: "Time together",
                    text: "Space for future family occasions.",
                  },
                  {
                    icon: ShieldCheck,
                    title: "A private circle",
                    text: "Privacy belongs in the foundation.",
                  },
                ].map(({ icon: Icon, title, text }) => (
                  <Card key={title}>
                    <CardContent>
                      <Icon
                        aria-hidden="true"
                        className="mb-4 size-6 text-primary"
                      />
                      <h4 className="text-card-heading font-semibold">
                        {title}
                      </h4>
                      <p className="mt-2 text-muted-foreground">{text}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </AppShell>
          <p className="text-caption text-muted-foreground">
            Desktop: collapsible sidebar. Tablet: navigation drawer. Mobile:
            bottom navigation and More menu. Resize the browser to explore each
            layout.
          </p>
        </TabsContent>
        <TabsContent value="public">
          <div className="overflow-clip rounded-lg border">
            <PublicLayout>
              <div className="py-12">
                <Badge variant="outline">Public layout preview</Badge>
                <h3 className="mt-6 text-page font-bold">
                  A warm welcome starts here.
                </h3>
                <p className="mt-3 max-w-xl text-muted-foreground">
                  Navigation and a flexible content area for future public
                  pages.
                </p>
              </div>
            </PublicLayout>
          </div>
        </TabsContent>
        <TabsContent value="authentication">
          <div className="overflow-clip rounded-lg border">
            <AuthLayout>
              <Card>
                <CardHeader>
                  <CardTitle>
                    <h3>A focused space</h3>
                  </CardTitle>
                  <CardDescription>
                    Authentication layout preview
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    A quiet, centered container for future authentication flows.
                    The active demo forms live on their own routes.
                  </p>
                </CardContent>
              </Card>
            </AuthLayout>
          </div>
        </TabsContent>
      </Tabs>
    </PreviewSection>
  );
}

