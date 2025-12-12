import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Search, 
  Plus, 
  MoreHorizontal, 
  Eye, 
  Edit, 
  UserX, 
  UserCheck,
  Users,
  Filter,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Wallet,
  Copy
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

// Mock data - will be replaced with real data
const mockResellers = [
  {
    id: "1",
    name: "Vikash Yadav",
    email: "vikash.yadav@gmail.com",
    phone: "+91 98765 43220",
    avatar: null,
    referralCode: "TN8A3F2B1C",
    manager: "Rahul Verma",
    walletBalance: "₹12,500",
    totalEarnings: "₹45,000",
    salesCount: 32,
    kycStatus: "verified",
    isActive: true,
    region: "Delhi NCR",
    joinedAt: "2024-01-20",
  },
  {
    id: "2",
    name: "Neha Gupta",
    email: "neha.gupta@gmail.com",
    phone: "+91 98765 43221",
    avatar: null,
    referralCode: "TN9B4C3D2E",
    manager: "Priya Sharma",
    walletBalance: "₹8,200",
    totalEarnings: "₹38,000",
    salesCount: 28,
    kycStatus: "verified",
    isActive: true,
    region: "Mumbai",
    joinedAt: "2024-02-15",
  },
  {
    id: "3",
    name: "Arjun Singh",
    email: "arjun.singh@gmail.com",
    phone: "+91 98765 43222",
    avatar: null,
    referralCode: "TN0C5D4E3F",
    manager: "Rahul Verma",
    walletBalance: "₹3,500",
    totalEarnings: "₹15,000",
    salesCount: 12,
    kycStatus: "pending",
    isActive: true,
    region: "Bangalore",
    joinedAt: "2024-03-01",
  },
  {
    id: "4",
    name: "Meera Patel",
    email: "meera.patel@gmail.com",
    phone: "+91 98765 43223",
    avatar: null,
    referralCode: "TN1D6E5F4G",
    manager: "Amit Kumar",
    walletBalance: "₹0",
    totalEarnings: "₹5,000",
    salesCount: 5,
    kycStatus: "rejected",
    isActive: false,
    region: "Ahmedabad",
    joinedAt: "2024-03-15",
  },
  {
    id: "5",
    name: "Rohit Sharma",
    email: "rohit.sharma@gmail.com",
    phone: "+91 98765 43224",
    avatar: null,
    referralCode: "TN2E7F6G5H",
    manager: "Priya Sharma",
    walletBalance: "₹22,000",
    totalEarnings: "₹68,000",
    salesCount: 45,
    kycStatus: "verified",
    isActive: true,
    region: "Chennai",
    joinedAt: "2024-01-10",
  },
];

export default function ResellersList() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [kycFilter, setKycFilter] = useState("all");
  const { toast } = useToast();

  const filteredResellers = mockResellers.filter((reseller) => {
    const matchesSearch =
      reseller.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reseller.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reseller.referralCode.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && reseller.isActive) ||
      (statusFilter === "inactive" && !reseller.isActive);
    const matchesKyc =
      kycFilter === "all" || reseller.kycStatus === kycFilter;
    return matchesSearch && matchesStatus && matchesKyc;
  });

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase();

  const copyReferralCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({
      title: "Copied!",
      description: `Referral code ${code} copied to clipboard`,
    });
  };

  const kycBadgeStyles = {
    verified: "badge-success",
    pending: "badge-warning",
    rejected: "badge-destructive",
  };

  const kycIcons = {
    verified: <ShieldCheck className="h-3 w-3" />,
    pending: <Clock className="h-3 w-3" />,
    rejected: <ShieldAlert className="h-3 w-3" />,
  };

  return (
    <AppLayout
      title="Resellers"
      description="Manage your network of resellers and affiliates"
    >
      <div className="space-y-6 animate-fade-in">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{mockResellers.length}</p>
                <p className="text-sm text-muted-foreground">Total Resellers</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {mockResellers.filter((r) => r.kycStatus === "verified").length}
                </p>
                <p className="text-sm text-muted-foreground">KYC Verified</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                <Clock className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {mockResellers.filter((r) => r.kycStatus === "pending").length}
                </p>
                <p className="text-sm text-muted-foreground">KYC Pending</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-info/10 flex items-center justify-center">
                <Wallet className="h-5 w-5 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">₹46,200</p>
                <p className="text-sm text-muted-foreground">Total Wallet</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Actions */}
        <div className="flex flex-col lg:flex-row gap-4 justify-between">
          <div className="flex flex-1 flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or referral code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[130px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <Select value={kycFilter} onValueChange={setKycFilter}>
              <SelectTrigger className="w-[140px]">
                <ShieldCheck className="h-4 w-4 mr-2" />
                <SelectValue placeholder="KYC" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All KYC</SelectItem>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Reseller
          </Button>
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Reseller</TableHead>
                  <TableHead>Referral Code</TableHead>
                  <TableHead>Manager</TableHead>
                  <TableHead className="text-right">Wallet</TableHead>
                  <TableHead className="text-center">Sales</TableHead>
                  <TableHead className="text-center">KYC</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredResellers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No resellers found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredResellers.map((reseller) => (
                    <TableRow key={reseller.id} className="hover:bg-muted/50">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={reseller.avatar || ""} />
                            <AvatarFallback className="bg-primary/10 text-primary text-sm">
                              {getInitials(reseller.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{reseller.name}</p>
                            <p className="text-xs text-muted-foreground">{reseller.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                            {reseller.referralCode}
                          </code>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => copyReferralCode(reseller.referralCode)}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{reseller.manager}</span>
                      </TableCell>
                      <TableCell className="text-right">
                        <p className="font-medium">{reseller.walletBalance}</p>
                        <p className="text-xs text-muted-foreground">
                          Total: {reseller.totalEarnings}
                        </p>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="font-medium">{reseller.salesCount}</span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={cn(
                            "gap-1 capitalize",
                            kycBadgeStyles[reseller.kycStatus as keyof typeof kycBadgeStyles]
                          )}
                        >
                          {kycIcons[reseller.kycStatus as keyof typeof kycIcons]}
                          {reseller.kycStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={cn(
                            reseller.isActive ? "badge-success" : "badge-destructive"
                          )}
                        >
                          {reseller.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Wallet className="h-4 w-4 mr-2" />
                              View Wallet
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className={reseller.isActive ? "text-destructive" : "text-success"}
                            >
                              {reseller.isActive ? (
                                <>
                                  <UserX className="h-4 w-4 mr-2" />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-4 w-4 mr-2" />
                                  Activate
                                </>
                              )}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
