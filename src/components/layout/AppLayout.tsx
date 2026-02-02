import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { GlobalSearch } from "@/components/header/GlobalSearch";
import { NotificationDropdown } from "@/components/header/NotificationDropdown";
import { useAuth } from "@/lib/auth";

interface AppLayoutProps {
  children: ReactNode;
  title?: string;
  description?: string;
}

export function AppLayout({ children, title, description }: AppLayoutProps) {
  const { isImpersonating } = useAuth();
  
  return (
    <SidebarProvider>
      <div className={`min-h-screen flex w-full ${isImpersonating ? "pt-10" : ""}`}>
        <AppSidebar />
        <SidebarInset className="flex-1">
          {/* Header */}
          <header className="sticky top-0 z-40 h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="flex h-full items-center gap-4 px-4 lg:px-6">
              <SidebarTrigger className="-ml-2" />
              
              {/* Global Search */}
              <div className="flex-1 max-w-md">
                <GlobalSearch />
              </div>

              <div className="flex items-center gap-2">
                {/* Theme Toggle */}
                <ThemeToggle />
                
                {/* Notifications */}
                <NotificationDropdown />
              </div>
            </div>
          </header>

          {/* Page content */}
          <main className="flex-1 p-4 lg:p-6">
            {(title || description) && (
              <div className="mb-6">
                {title && <h1 className="text-2xl font-bold tracking-tight">{title}</h1>}
                {description && <p className="text-muted-foreground mt-1">{description}</p>}
              </div>
            )}
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
