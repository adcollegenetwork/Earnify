import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Settings2, GripVertical, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DashboardWidget {
  id: string;
  title: string;
  description: string;
  visible: boolean;
  order: number;
}

interface DashboardCustomizerProps {
  widgets: DashboardWidget[];
  onWidgetsChange: (widgets: DashboardWidget[]) => void;
}

const STORAGE_KEY = "dashboard_widgets_config";

export function useDashboardWidgets(defaultWidgets: DashboardWidget[]) {
  const [widgets, setWidgets] = useState<DashboardWidget[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        // Merge stored config with defaults (in case new widgets were added)
        return defaultWidgets.map((defaultWidget) => {
          const storedWidget = parsed.find((w: DashboardWidget) => w.id === defaultWidget.id);
          return storedWidget
            ? { ...defaultWidget, visible: storedWidget.visible, order: storedWidget.order }
            : defaultWidget;
        }).sort((a, b) => a.order - b.order);
      } catch {
        return defaultWidgets;
      }
    }
    return defaultWidgets;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(widgets));
  }, [widgets]);

  return [widgets, setWidgets] as const;
}

export function DashboardCustomizer({ widgets, onWidgetsChange }: DashboardCustomizerProps) {
  const [localWidgets, setLocalWidgets] = useState(widgets);
  const [draggedItem, setDraggedItem] = useState<string | null>(null);

  useEffect(() => {
    setLocalWidgets(widgets);
  }, [widgets]);

  const handleToggle = (id: string) => {
    setLocalWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w))
    );
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedItem(id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    if (draggedItem && draggedItem !== id) {
      const draggedIndex = localWidgets.findIndex((w) => w.id === draggedItem);
      const targetIndex = localWidgets.findIndex((w) => w.id === id);

      if (draggedIndex !== -1 && targetIndex !== -1) {
        const newWidgets = [...localWidgets];
        const [removed] = newWidgets.splice(draggedIndex, 1);
        newWidgets.splice(targetIndex, 0, removed);
        
        // Update order
        const updatedWidgets = newWidgets.map((w, i) => ({ ...w, order: i }));
        setLocalWidgets(updatedWidgets);
      }
    }
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
  };

  const handleSave = () => {
    onWidgetsChange(localWidgets);
  };

  const handleReset = () => {
    const reset = localWidgets.map((w, i) => ({ ...w, visible: true, order: i }));
    setLocalWidgets(reset);
  };

  const visibleCount = localWidgets.filter((w) => w.visible).length;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Settings2 className="h-4 w-4" />
          Customize
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Customize Dashboard</SheetTitle>
          <SheetDescription>
            Show, hide, or reorder dashboard widgets. Drag to reorder.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          <div className="text-sm text-muted-foreground">
            {visibleCount} of {localWidgets.length} widgets visible
          </div>

          <div className="space-y-2">
            {localWidgets.map((widget) => (
              <div
                key={widget.id}
                draggable
                onDragStart={(e) => handleDragStart(e, widget.id)}
                onDragOver={(e) => handleDragOver(e, widget.id)}
                onDragEnd={handleDragEnd}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-lg border bg-card transition-all cursor-move",
                  draggedItem === widget.id && "opacity-50 border-primary",
                  !widget.visible && "opacity-60"
                )}
              >
                <GripVertical className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{widget.title}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {widget.description}
                  </p>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 flex-shrink-0"
                  onClick={() => handleToggle(widget.id)}
                >
                  {widget.visible ? (
                    <Eye className="h-4 w-4 text-primary" />
                  ) : (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-4">
            <Button onClick={handleSave} className="flex-1">
              Save Changes
            </Button>
            <Button variant="outline" onClick={handleReset}>
              Reset
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
