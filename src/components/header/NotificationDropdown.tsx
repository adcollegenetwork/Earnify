import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Bell, ShoppingCart, Wallet, CheckCircle, AlertCircle, FileText } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Notification {
  id: string;
  type: "order" | "commission" | "payout" | "kyc";
  title: string;
  message: string;
  createdAt: Date;
  read: boolean;
}

export function NotificationDropdown() {
  const navigate = useNavigate();
  const { user, isAdmin, isReseller, isFinance } = useAuth();
  const [readNotifications, setReadNotifications] = useState<Set<string>>(new Set());

  // Load read notifications from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(`notifications_read_${user?.id}`);
    if (stored) {
      setReadNotifications(new Set(JSON.parse(stored)));
    }
  }, [user?.id]);

  // Fetch different notifications based on role
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["header-notifications", user?.id, isAdmin, isReseller],
    queryFn: async () => {
      const notifs: Notification[] = [];

      if (isAdmin || isFinance) {
        // Admin sees: pending orders, pending KYC, pending payouts
        const { data: pendingOrders } = await supabase
          .from("orders")
          .select("id, order_number, customer_name, created_at")
          .eq("order_status", "pending")
          .order("created_at", { ascending: false })
          .limit(5);

        pendingOrders?.forEach((order) => {
          notifs.push({
            id: `order-${order.id}`,
            type: "order",
            title: "Pending Order",
            message: `Order ${order.order_number} from ${order.customer_name}`,
            createdAt: new Date(order.created_at),
            read: readNotifications.has(`order-${order.id}`),
          });
        });

        const { data: pendingKyc } = await supabase
          .from("reseller_details")
          .select("id, user_id, created_at")
          .eq("kyc_status", "pending")
          .order("created_at", { ascending: false })
          .limit(3);

        pendingKyc?.forEach((kyc) => {
          notifs.push({
            id: `kyc-${kyc.id}`,
            type: "kyc",
            title: "KYC Pending",
            message: "New reseller KYC verification required",
            createdAt: new Date(kyc.created_at),
            read: readNotifications.has(`kyc-${kyc.id}`),
          });
        });

        const { data: pendingPayouts } = await supabase
          .from("payout_requests")
          .select("id, amount, created_at")
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(3);

        pendingPayouts?.forEach((payout) => {
          notifs.push({
            id: `payout-${payout.id}`,
            type: "payout",
            title: "Payout Request",
            message: `₹${payout.amount.toLocaleString("en-IN")} payout requested`,
            createdAt: new Date(payout.created_at),
            read: readNotifications.has(`payout-${payout.id}`),
          });
        });
      } else if (isReseller && user) {
        // Reseller sees: their recent commissions, payout updates
        const { data: recentCommissions } = await supabase
          .from("commissions")
          .select("id, commission_amount, status, created_at")
          .eq("reseller_id", user.id)
          .in("status", ["approved", "paid"])
          .order("created_at", { ascending: false })
          .limit(5);

        recentCommissions?.forEach((comm) => {
          notifs.push({
            id: `commission-${comm.id}`,
            type: "commission",
            title: comm.status === "approved" ? "Commission Approved" : "Commission Paid",
            message: `₹${comm.commission_amount.toLocaleString("en-IN")} ${comm.status}`,
            createdAt: new Date(comm.created_at),
            read: readNotifications.has(`commission-${comm.id}`),
          });
        });

        const { data: resellerPayouts } = await supabase
          .from("payout_requests")
          .select("id, amount, status, updated_at")
          .eq("reseller_id", user.id)
          .in("status", ["approved", "completed", "rejected"])
          .order("updated_at", { ascending: false })
          .limit(3);

        resellerPayouts?.forEach((payout) => {
          notifs.push({
            id: `payout-${payout.id}`,
            type: "payout",
            title: `Payout ${payout.status.charAt(0).toUpperCase() + payout.status.slice(1)}`,
            message: `₹${payout.amount.toLocaleString("en-IN")}`,
            createdAt: new Date(payout.updated_at),
            read: readNotifications.has(`payout-${payout.id}`),
          });
        });
      }

      return notifs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    },
    enabled: !!user,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAsRead = (notificationId: string) => {
    const newRead = new Set(readNotifications);
    newRead.add(notificationId);
    setReadNotifications(newRead);
    localStorage.setItem(
      `notifications_read_${user?.id}`,
      JSON.stringify([...newRead])
    );
  };

  const markAllAsRead = () => {
    const newRead = new Set(notifications.map((n) => n.id));
    setReadNotifications(newRead);
    localStorage.setItem(
      `notifications_read_${user?.id}`,
      JSON.stringify([...newRead])
    );
  };

  const getIcon = (type: Notification["type"]) => {
    switch (type) {
      case "order":
        return <ShoppingCart className="h-4 w-4 text-blue-500" />;
      case "commission":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "payout":
        return <Wallet className="h-4 w-4 text-orange-500" />;
      case "kyc":
        return <FileText className="h-4 w-4 text-purple-500" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    markAsRead(notification.id);
    switch (notification.type) {
      case "order":
        navigate("/orders");
        break;
      case "commission":
        navigate("/commissions");
        break;
      case "payout":
        navigate("/payouts");
        break;
      case "kyc":
        navigate("/resellers");
        break;
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-0.5 -right-0.5 h-5 w-5 p-0 flex items-center justify-center text-[10px] font-medium"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Notifications</span>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-0 text-xs text-primary hover:underline"
              onClick={markAllAsRead}
            >
              Mark all as read
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <ScrollArea className="h-[300px]">
          {isLoading ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              Loading...
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No notifications
            </div>
          ) : (
            notifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className={`flex items-start gap-3 p-3 cursor-pointer ${
                  !notification.read ? "bg-muted/50" : ""
                }`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="mt-0.5">{getIcon(notification.type)}</div>
                <div className="flex-1 space-y-1">
                  <p className="text-sm font-medium leading-none">
                    {notification.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {notification.message}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDistanceToNow(notification.createdAt, { addSuffix: true })}
                  </p>
                </div>
                {!notification.read && (
                  <div className="h-2 w-2 rounded-full bg-primary" />
                )}
              </DropdownMenuItem>
            ))
          )}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
