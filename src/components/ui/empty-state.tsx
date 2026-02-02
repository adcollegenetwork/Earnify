import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { 
  Package, 
  ShoppingCart, 
  Users, 
  FileText, 
  Wallet, 
  BarChart3,
  Bell,
  MessageSquare,
  FolderOpen,
  Search,
  Plus
} from "lucide-react";

type EmptyStateType = 
  | "orders" 
  | "products" 
  | "users" 
  | "documents" 
  | "wallet" 
  | "reports" 
  | "notifications" 
  | "messages" 
  | "files" 
  | "search"
  | "generic";

interface EmptyStateProps {
  type?: EmptyStateType;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

const iconMap: Record<EmptyStateType, React.ReactNode> = {
  orders: <ShoppingCart className="h-12 w-12" />,
  products: <Package className="h-12 w-12" />,
  users: <Users className="h-12 w-12" />,
  documents: <FileText className="h-12 w-12" />,
  wallet: <Wallet className="h-12 w-12" />,
  reports: <BarChart3 className="h-12 w-12" />,
  notifications: <Bell className="h-12 w-12" />,
  messages: <MessageSquare className="h-12 w-12" />,
  files: <FolderOpen className="h-12 w-12" />,
  search: <Search className="h-12 w-12" />,
  generic: <FolderOpen className="h-12 w-12" />,
};

const defaultContent: Record<EmptyStateType, { title: string; description: string; actionLabel: string }> = {
  orders: {
    title: "No orders yet",
    description: "Orders will appear here once customers make purchases.",
    actionLabel: "Create Order",
  },
  products: {
    title: "No products available",
    description: "Products will be listed here once they are added.",
    actionLabel: "Add Product",
  },
  users: {
    title: "No users found",
    description: "Users will appear here once they register.",
    actionLabel: "Invite User",
  },
  documents: {
    title: "No documents uploaded",
    description: "Upload your documents to complete verification.",
    actionLabel: "Upload Document",
  },
  wallet: {
    title: "No transactions yet",
    description: "Your transaction history will appear here.",
    actionLabel: "View Wallet",
  },
  reports: {
    title: "No data available",
    description: "Reports will be generated once there is activity.",
    actionLabel: "View Reports",
  },
  notifications: {
    title: "All caught up!",
    description: "You have no new notifications.",
    actionLabel: "View All",
  },
  messages: {
    title: "No messages",
    description: "Your conversation history will appear here.",
    actionLabel: "Start Chat",
  },
  files: {
    title: "No files found",
    description: "Upload files to see them here.",
    actionLabel: "Upload File",
  },
  search: {
    title: "No results found",
    description: "Try adjusting your search or filters.",
    actionLabel: "Clear Search",
  },
  generic: {
    title: "Nothing here yet",
    description: "Content will appear here once available.",
    actionLabel: "Get Started",
  },
};

export function EmptyState({ 
  type = "generic", 
  title, 
  description, 
  actionLabel, 
  onAction,
  className 
}: EmptyStateProps) {
  const defaults = defaultContent[type];
  const icon = iconMap[type];

  return (
    <div className={cn(
      "flex flex-col items-center justify-center py-12 px-4 text-center",
      className
    )}>
      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4 text-muted-foreground">
        {icon}
      </div>
      <h3 className="text-lg font-semibold mb-1">
        {title || defaults.title}
      </h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-4">
        {description || defaults.description}
      </p>
      {onAction && (
        <Button onClick={onAction} className="gap-2">
          <Plus className="h-4 w-4" />
          {actionLabel || defaults.actionLabel}
        </Button>
      )}
    </div>
  );
}
