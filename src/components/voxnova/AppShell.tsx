import type { ReactNode } from "react";
import { AudioLines } from "lucide-react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppSidebar } from "./AppSidebar";
import { BrandIntro } from "./BrandIntro";
import { MotionSystem, PageTransition } from "./MotionSystem";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MotionSystem><BrandIntro /><TooltipProvider delayDuration={300}>
      <SidebarProvider>
        <div className="flex min-h-screen w-full">
          <AppSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b bg-background/70 backdrop-blur-xl">
              <SidebarTrigger className="ml-2" aria-label="Toggle sidebar" />
              <span className="flex items-center gap-2 text-sm font-semibold md:hidden">
                <AudioLines className="h-4 w-4 text-primary" /> VOXNOVA
              </span>
            </header>
            <main className="min-w-0 flex-1"><PageTransition>{children}</PageTransition></main>
          </div>
        </div>
      </SidebarProvider>
    </TooltipProvider></MotionSystem>
  );
}
