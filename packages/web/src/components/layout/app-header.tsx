"use client";

import Link from "next/link";
import { Menu, Hammer } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
} from "@/components/ui/sheet";
import { AppSidebar } from "./app-sidebar";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 h-14 flex items-center gap-3 px-4 border-b border-border bg-background/80 backdrop-blur-sm lg:hidden">
      <Sheet>
        <SheetTrigger
          render={<Button variant="ghost" size="icon-sm" />}
        >
          <Menu className="h-5 w-5" />
          <span className="sr-only">Open sidebar</span>
        </SheetTrigger>
        <SheetContent side="left" showCloseButton={false} className="p-0 w-64">
          <AppSidebar />
        </SheetContent>
      </Sheet>
      <Link href="/" className="flex items-center gap-2">
        <Hammer className="h-4 w-4 text-primary" />
        <span className="font-heading font-bold text-lg">Forge</span>
      </Link>
    </header>
  );
}
