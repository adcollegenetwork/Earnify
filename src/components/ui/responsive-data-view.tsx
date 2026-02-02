import * as React from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

interface Column<T> {
  key: string;
  header: string;
  render: (item: T) => React.ReactNode;
  className?: string;
  hideOnMobile?: boolean;
}

interface ResponsiveDataViewProps<T> {
  data: T[];
  columns: Column<T>[];
  isLoading?: boolean;
  emptyState?: React.ReactNode;
  renderMobileCard: (item: T) => React.ReactNode;
  keyExtractor: (item: T) => string;
  className?: string;
}

export function ResponsiveDataView<T>({
  data,
  columns,
  isLoading,
  emptyState,
  renderMobileCard,
  keyExtractor,
  className,
}: ResponsiveDataViewProps<T>) {
  const isMobile = useIsMobile();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="text-center py-10 text-muted-foreground">
        {emptyState || "No data found"}
      </div>
    );
  }

  // Mobile: Card view
  if (isMobile) {
    return (
      <div className={cn("space-y-3", className)}>
        {data.map((item) => (
          <Card key={keyExtractor(item)} className="overflow-hidden">
            <CardContent className="p-4">
              {renderMobileCard(item)}
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // Desktop: Table view
  return (
    <div className={cn("bg-card rounded-xl border border-border overflow-hidden", className)}>
      <table className="w-full">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            {columns
              .filter((col) => !col.hideOnMobile)
              .map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "h-12 px-4 text-left align-middle font-medium text-muted-foreground text-sm",
                    col.className
                  )}
                >
                  {col.header}
                </th>
              ))}
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr
              key={keyExtractor(item)}
              className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors"
            >
              {columns
                .filter((col) => !col.hideOnMobile)
                .map((col) => (
                  <td
                    key={col.key}
                    className={cn("p-4 align-middle", col.className)}
                  >
                    {col.render(item)}
                  </td>
                ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
