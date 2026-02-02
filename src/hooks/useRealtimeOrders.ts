import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

interface NewOrder {
  id: string;
  order_number: string;
  customer_name: string;
  final_amount: number;
  created_at: string;
}

export function useRealtimeOrders() {
  const { isAdmin, isFinance } = useAuth();
  const queryClient = useQueryClient();

  // Fetch unread order count
  const { data: unreadCount = 0, refetch: refetchCount } = useQuery({
    queryKey: ["unread-orders-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .is("admin_read_at", null);

      if (error) throw error;
      return count || 0;
    },
    enabled: isAdmin || isFinance,
    refetchInterval: 30000, // Refresh every 30 seconds as backup
  });

  // Subscribe to new orders for admins
  useEffect(() => {
    if (!isAdmin && !isFinance) return;

    const channel = supabase
      .channel("new-orders-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
        },
        (payload) => {
          const newOrder = payload.new as NewOrder;
          
          // Show toast notification
          toast.success(`New Order Received! #${newOrder.order_number}`, {
            description: `${newOrder.customer_name} - ₹${newOrder.final_amount?.toLocaleString("en-IN")}`,
            duration: 10000,
            action: {
              label: "View Order",
              onClick: () => {
                window.location.href = "/orders";
              },
            },
          });

          // Invalidate queries to refresh data
          queryClient.invalidateQueries({ queryKey: ["orders"] });
          queryClient.invalidateQueries({ queryKey: ["unread-orders-count"] });
          refetchCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin, isFinance, queryClient, refetchCount]);

  // Mark order as read
  const markAsRead = async (orderId: string) => {
    await supabase
      .from("orders")
      .update({ admin_read_at: new Date().toISOString() })
      .eq("id", orderId);
    
    refetchCount();
  };

  // Mark all orders as read
  const markAllAsRead = async () => {
    await supabase
      .from("orders")
      .update({ admin_read_at: new Date().toISOString() })
      .is("admin_read_at", null);
    
    refetchCount();
  };

  return {
    unreadCount,
    markAsRead,
    markAllAsRead,
    refetchCount,
  };
}
