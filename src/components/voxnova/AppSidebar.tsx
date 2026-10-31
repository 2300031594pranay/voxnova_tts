import { Link, useRouterState } from "@tanstack/react-router";
import {
  Accessibility,
  AudioLines,
  FileText,
  History,
  Info,
  LayoutDashboard,
  Mic2,
  Moon,
  Settings,
  Sun,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { applyTheme, getTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";

const NAV = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Speech Studio", url: "/studio", icon: AudioLines },
  { title: "My Voices", url: "/voices", icon: Mic2 },
  { title: "Speech History", url: "/history", icon: History },
  { title: "Documents", url: "/documents", icon: FileText },
  { title: "Accessibility", url: "/accessibility", icon: Accessibility },
  { title: "Settings", url: "/settings", icon: Settings },
] as const;

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => setTheme(getTheme()), []);

  const currentPath = useRouterState({ select: (r) => r.location.pathname });
  const isActive = (path: string) => (path === "/" ? currentPath === "/" : currentPath.startsWith(path));

  const toggleTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link to="/" className="flex items-center gap-3 px-1 py-2" aria-label="VOXNOVA home">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
            <AudioLines className="h-5 w-5" aria-hidden />
          </span>
          {!collapsed && (
            <span className="leading-tight">
              <span className="block font-display text-base font-bold tracking-tight">VOXNOVA</span>
              <span className="block text-[10px] text-muted-foreground">Intelligent Speech System</span>
            </span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Studio</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                    className="transition-colors"
                  >
                    <Link
                      to={item.url}
                      onClick={() => isMobile && setOpenMobile(false)}
                      className="relative flex items-center gap-2"
                    >
                      {isActive(item.url) && <motion.span layoutId="nav-indicator" className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-primary" transition={{ type: "spring", stiffness: 400, damping: 35 }} />}
                      <item.icon className="h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={isActive("/about")} tooltip="About VOXNOVA">
              <Link to="/about" className="flex items-center gap-2">
                <Info className="h-4 w-4" />
                {!collapsed && <span>About</span>}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={toggleTheme}
              tooltip={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className={cn("flex items-center gap-2")}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {!collapsed && <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
