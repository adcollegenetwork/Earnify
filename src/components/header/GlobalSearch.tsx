import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { Search, ShoppingCart, Users, BookOpen, Wallet, FileText } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";

interface SearchResult {
  id: string;
  type: "order" | "reseller" | "course" | "payout";
  title: string;
  subtitle: string;
  url: string;
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const debouncedQuery = useDebounce(query, 300);
  const navigate = useNavigate();
  const { isAdmin, isFinance, isSupport } = useAuth();

  // Keyboard shortcut to open search
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery || searchQuery.length < 2) {
      setResults([]);
      return;
    }

    setLoading(true);
    const searchResults: SearchResult[] = [];

    try {
      // Search Orders
      const { data: orders } = await supabase
        .from("orders")
        .select("id, order_number, customer_name, customer_email")
        .or(`order_number.ilike.%${searchQuery}%,customer_name.ilike.%${searchQuery}%,customer_email.ilike.%${searchQuery}%`)
        .limit(5);

      if (orders) {
        orders.forEach((order) => {
          searchResults.push({
            id: order.id,
            type: "order",
            title: `Order ${order.order_number}`,
            subtitle: order.customer_name,
            url: "/orders",
          });
        });
      }

      // Search Courses
      const { data: courses } = await supabase
        .from("courses")
        .select("id, name, price")
        .ilike("name", `%${searchQuery}%`)
        .limit(5);

      if (courses) {
        courses.forEach((course) => {
          searchResults.push({
            id: course.id,
            type: "course",
            title: course.name,
            subtitle: `₹${course.price}`,
            url: "/products",
          });
        });
      }

      // Admin-only searches
      if (isAdmin || isSupport || isFinance) {
        // Search Resellers (via profiles)
        const { data: resellers } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .or(`full_name.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%`)
          .limit(5);

        if (resellers) {
          resellers.forEach((reseller) => {
            searchResults.push({
              id: reseller.id,
              type: "reseller",
              title: reseller.full_name,
              subtitle: reseller.email,
              url: "/resellers",
            });
          });
        }

        // Search Payouts
        const { data: payouts } = await supabase
          .from("payout_requests")
          .select("id, amount, status")
          .eq("status", searchQuery.toLowerCase())
          .limit(3);

        if (payouts) {
          payouts.forEach((payout) => {
            searchResults.push({
              id: payout.id,
              type: "payout",
              title: `Payout ₹${payout.amount}`,
              subtitle: payout.status,
              url: "/payouts",
            });
          });
        }
      }

      setResults(searchResults);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setLoading(false);
    }
  }, [isAdmin, isFinance, isSupport]);

  useEffect(() => {
    performSearch(debouncedQuery);
  }, [debouncedQuery, performSearch]);

  const handleSelect = (result: SearchResult) => {
    setOpen(false);
    setQuery("");
    navigate(result.url);
  };

  const getIcon = (type: SearchResult["type"]) => {
    switch (type) {
      case "order":
        return <ShoppingCart className="h-4 w-4 text-blue-500" />;
      case "reseller":
        return <Users className="h-4 w-4 text-green-500" />;
      case "course":
        return <BookOpen className="h-4 w-4 text-purple-500" />;
      case "payout":
        return <Wallet className="h-4 w-4 text-orange-500" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  return (
    <>
      <Button
        variant="outline"
        className="relative h-9 w-full max-w-md justify-start bg-muted/50 border-0 text-sm text-muted-foreground hover:bg-muted"
        onClick={() => setOpen(true)}
      >
        <Search className="mr-2 h-4 w-4" />
        <span className="hidden sm:inline-flex">Search orders, users...</span>
        <span className="inline-flex sm:hidden">Search...</span>
        <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
          <span className="text-xs">⌘</span>K
        </kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Search orders, courses, resellers..."
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          {loading && (
            <div className="py-6 text-center text-sm text-muted-foreground">
              Searching...
            </div>
          )}
          {!loading && query.length >= 2 && results.length === 0 && (
            <CommandEmpty>No results found.</CommandEmpty>
          )}
          {!loading && results.length > 0 && (
            <>
              {["order", "course", "reseller", "payout"].map((type) => {
                const typeResults = results.filter((r) => r.type === type);
                if (typeResults.length === 0) return null;
                
                const groupLabel = {
                  order: "Orders",
                  course: "Courses",
                  reseller: "Resellers",
                  payout: "Payouts",
                }[type];

                return (
                  <CommandGroup key={type} heading={groupLabel}>
                    {typeResults.map((result) => (
                      <CommandItem
                        key={result.id}
                        value={`${result.title} ${result.subtitle}`}
                        onSelect={() => handleSelect(result)}
                        className="flex items-center gap-3 cursor-pointer"
                      >
                        {getIcon(result.type as SearchResult["type"])}
                        <div className="flex flex-col">
                          <span className="font-medium">{result.title}</span>
                          <span className="text-xs text-muted-foreground">
                            {result.subtitle}
                          </span>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                );
              })}
            </>
          )}
          {!loading && query.length < 2 && (
            <div className="py-6 text-center text-sm text-muted-foreground">
              Type at least 2 characters to search...
            </div>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
