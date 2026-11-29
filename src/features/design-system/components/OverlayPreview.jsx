"use client";

import { useState } from "react";
import { Info, MoreHorizontal, Heart, Copy, Pencil } from "lucide-react";
import { toast } from "sonner";
import { PreviewSection } from "@/features/design-system/components/PreviewSection";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

export function OverlayPreview() {
  const [favorite, setFavorite] = useState(false);
  return (
    <PreviewSection
      id="overlays"
      title="Room for a focused moment"
      description="Radix primitives handle keyboard interaction, dismissal, and focus management. Try Tab, arrow keys, Enter, and Escape."
    >
      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-surface p-6">
        <Dialog>
          <DialogTrigger asChild>
            <Button>Open sample dialog</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>A memory worth keeping</DialogTitle>
              <DialogDescription>
                A demonstration of a focused, accessible dialog. Nothing is
                saved.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="dialog-memory">Sample title</Label>
              <Input id="dialog-memory" defaultValue="Tea in the garden" />
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancel</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button
                  onClick={() => toast.success("Dialog interaction complete")}
                >
                  Done
                </Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <ConfirmDialog
          trigger={<Button variant="outline">Open confirmation</Button>}
          title="Remove this sample memory?"
          description="This only demonstrates a confirmation. No family data is removed."
          destructive
          confirmLabel="Remove sample"
          onConfirm={() => toast("Sample removal confirmed")}
        />
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline">Open sample sheet</Button>
          </SheetTrigger>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Memory details</SheetTitle>
              <SheetDescription>
                A side panel for a future focused task.
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-4 px-4">
              <p className="font-semibold">Tea in the garden</p>
              <p className="text-muted-foreground">
                A fictional Sunday afternoon, a favorite cup, and a story that
                made everyone laugh.
              </p>
            </div>
          </SheetContent>
        </Sheet>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <MoreHorizontal aria-hidden="true" className="size-5" />
              Sample menu
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>Memory actions</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => toast("Edit action preview")}>
              <Pencil aria-hidden="true" className="size-4" />
              Edit sample
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => toast("Copy action preview — no clipboard write")}
            >
              <Copy aria-hidden="true" className="size-4" />
              Copy sample
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={favorite}
              onCheckedChange={setFavorite}
            >
              <Heart aria-hidden="true" className="size-4" />
              Favorite
            </DropdownMenuCheckboxItem>
            <DropdownMenuItem disabled>Share · coming soon</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline">Open popover</Button>
          </PopoverTrigger>
          <PopoverContent
            aria-label="Sample context"
            className="max-w-[calc(100vw-2rem)] space-y-3"
          >
            <h3 className="text-card-heading font-semibold">A small detail</h3>
            <p className="text-muted-foreground">
              Popovers add context without losing your place.
            </p>
            <Label htmlFor="popover-note">Sample note</Label>
            <Input id="popover-note" placeholder="Add a little context" />
          </PopoverContent>
        </Popover>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="About keyboard support"
            >
              <Info aria-hidden="true" className="size-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            Keyboard focus also reveals this hint.
          </TooltipContent>
        </Tooltip>
      </div>
    </PreviewSection>
  );
}
