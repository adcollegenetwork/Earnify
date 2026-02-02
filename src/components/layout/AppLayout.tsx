import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { MobileBottomNav } from "./MobileBottomNav";
import { ThemeToggle } from "@/components/ThemeToggle";
import { GlobalSearch } from "@/components/header/GlobalSearch";
import { NotificationDropdown } from "@/components/header/NotificationDropdown";
import { ValidityBadge } from "@/components/header/ValidityBadge";
import { useAuth } from "@/lib/auth";
import { useIsMobile } from "@/hooks/use-mobile";

export interface AppLayoutProps {
  children: ReactNode;
  title?: string;
  description?: string;
  headerActions?: ReactNode;
}

export function AppLayout({ children, title, description, headerActions }: AppLayoutProps) {
  const { isImpersonating } = useAuth();
  const isMobile = useIsMobile();
  
  return (
    <SidebarProvider>
      <div className={`min-h-screen flex w-full ${isImpersonating ? "pt-10" : ""}`}>
        {/* Hide sidebar on mobile */}
        {!isMobile && <AppSidebar />}
        <SidebarInset className="flex-1">
          {/* Header */}
          <header className="sticky top-0 z-40 h-14 md:h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="flex h-full items-center gap-2 md:gap-4 px-3 md:px-6">
              {!isMobile && <SidebarTrigger className="-ml-2" />}
              
              {/* Global Search */}
              <div className="flex-1 max-w-md">
                <GlobalSearch />
              </div>

              <div className="flex items-center gap-1 md:gap-2">
                {/* Reseller Validity Badge */}
                <ValidityBadge />
                
                {/* Theme Toggle */}
                <ThemeToggle />
                
                {/* Notifications */}
                <NotificationDropdown />
              </div>
            </div>
          </header>

          {/* Page content with padding for mobile bottom nav */}
          <main className={`flex-1 p-3 md:p-6 ${isMobile ? "pb-20" : ""}`}>
            {(title || description || headerActions) && (
              <div className="mb-4 md:mb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                  {title && <h1 className="text-xl md:text-2xl font-bold tracking-tight">{title}</h1>}
                  {description && <p className="text-muted-foreground text-sm md:text-base mt-1">{description}</p>}
                </div>
                {headerActions && <div className="flex-shrink-0">{headerActions}</div>}
              </div>
            )}
            {children}
          </main>
        </SidebarInset>
        
        {/* Mobile Bottom Navigation */}
        <MobileBottomNav />
      </div>
    </SidebarProvider>
  );
}
