import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Search,
  Plus,
  MoreHorizontal,
  Mail,
  MessageSquare,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  Bell,
  Image as ImageIcon,
  Calendar,
  MapPin,
  Sparkles,
  ChevronDown,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan",
  "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal"
];

const channelIcons: Record<string, React.ReactNode> = {
  email: <Mail className="h-4 w-4" />,
  whatsapp: <MessageSquare className="h-4 w-4" />,
  popup: <Bell className="h-4 w-4" />,
};

const channelStyles: Record<string, string> = {
  email: "bg-info/10 text-info border-info/20",
  whatsapp: "bg-success/10 text-success border-success/20",
  popup: "bg-primary/10 text-primary border-primary/20",
};

const statusStyles: Record<string, string> = {
  pending: "bg-warning/10 text-warning border-warning/20",
  sent: "bg-success/10 text-success border-success/20",
  failed: "bg-destructive/10 text-destructive border-destructive/20",
};

interface PopupFormData {
  name: string;
  channel: string;
  subject: string;
  body: string;
  // Popup-specific fields
  image_url: string;
  secondary_image_url: string;
  display_start: string;
  display_end: string;
  popup_duration: number;
  notification_type: string;
  show_effects: boolean;
  target_states: string[];
  target_pincodes: string;
}

const initialFormData: PopupFormData = {
  name: "",
  channel: "email",
  subject: "",
  body: "",
  image_url: "",
  secondary_image_url: "",
  display_start: "",
  display_end: "",
  popup_duration: 5,
  notification_type: "standard",
  show_effects: false,
  target_states: [],
  target_pincodes: "",
};

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState<PopupFormData>(initialFormData);
  const [statesOpen, setStatesOpen] = useState(false);

  const { data: templates = [], isLoading: templatesLoading } = useQuery({
    queryKey: ["notification-templates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notification_templates")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: logs = [], isLoading: logsLoading } = useQuery({
    queryKey: ["notification-logs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notification_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: PopupFormData) => {
      const insertData: any = {
        name: data.name,
        channel: data.channel,
        subject: data.subject || null,
        body: data.body,
        is_active: true,
      };

      // Add popup-specific fields
      if (data.channel === "popup") {
        insertData.image_url = data.image_url || null;
        insertData.secondary_image_url = data.secondary_image_url || null;
        insertData.display_start = data.display_start || null;
        insertData.display_end = data.display_end || null;
        insertData.popup_duration = data.popup_duration;
        insertData.notification_type = data.notification_type;
        insertData.show_effects = data.show_effects;
        insertData.target_states = data.target_states.length > 0 ? data.target_states : null;
        insertData.target_pincodes = data.target_pincodes 
          ? data.target_pincodes.split(",").map(p => p.trim()).filter(p => p)
          : null;
      }

      const { error } = await supabase.from("notification_templates").insert(insertData);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notification-templates"] });
      queryClient.invalidateQueries({ queryKey: ["admin-badges"] });
      toast.success("Template created");
      setDialogOpen(false);
      setFormData(initialFormData);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create template");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("notification_templates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notification-templates"] });
      queryClient.invalidateQueries({ queryKey: ["admin-badges"] });
      toast.success("Template deleted");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to delete template");
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("notification_templates")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notification-templates"] });
      queryClient.invalidateQueries({ queryKey: ["admin-badges"] });
      toast.success("Template updated");
    },
  });

  const filteredTemplates = templates.filter((template) =>
    template.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const stats = {
    templates: templates.length,
    emailTemplates: templates.filter((t) => t.channel === "email").length,
    popupTemplates: templates.filter((t) => t.channel === "popup").length,
    sentLogs: logs.filter((l) => l.status === "sent").length,
  };

  const handleStateToggle = (state: string) => {
    setFormData(prev => ({
      ...prev,
      target_states: prev.target_states.includes(state)
        ? prev.target_states.filter(s => s !== state)
        : [...prev.target_states, state]
    }));
  };

  const handleSelectAllStates = () => {
    if (formData.target_states.length === INDIAN_STATES.length) {
      setFormData(prev => ({ ...prev, target_states: [] }));
    } else {
      setFormData(prev => ({ ...prev, target_states: [...INDIAN_STATES] }));
    }
  };

  return (
    <AppLayout
      title="Notification System"
      description="Manage email, WhatsApp and popup notification templates"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Templates</CardTitle>
              <Bell className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.templates}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Email Templates</CardTitle>
              <Mail className="h-4 w-4 text-info" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.emailTemplates}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Popup Templates</CardTitle>
              <Sparkles className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.popupTemplates}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Sent Notifications</CardTitle>
              <Send className="h-4 w-4 text-success" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.sentLogs}</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="templates" className="space-y-4">
          <TabsList>
            <TabsTrigger value="templates">Templates</TabsTrigger>
            <TabsTrigger value="logs">Notification Logs</TabsTrigger>
          </TabsList>

          <TabsContent value="templates" className="space-y-4">
            {/* Filters and Add Button */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search templates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Template
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create Notification Template</DialogTitle>
                    <DialogDescription>
                      Create a new email, WhatsApp, or popup notification template.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Template Name</Label>
                        <Input
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g., Welcome Email"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Channel</Label>
                        <Select
                          value={formData.channel}
                          onValueChange={(value) => setFormData({ ...formData, channel: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="email">Email</SelectItem>
                            <SelectItem value="whatsapp">WhatsApp</SelectItem>
                            <SelectItem value="popup">Dashboard Popup</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {formData.channel === "email" && (
                      <div className="space-y-2">
                        <Label>Subject</Label>
                        <Input
                          value={formData.subject}
                          onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                          placeholder="Email subject line"
                        />
                      </div>
                    )}

                    {/* Popup-specific fields */}
                    {formData.channel === "popup" && (
                      <>
                        <Separator />
                        <div className="space-y-4">
                          <h4 className="font-medium flex items-center gap-2">
                            <ImageIcon className="h-4 w-4" />
                            Image Settings
                          </h4>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>Primary Image URL</Label>
                              <Input
                                value={formData.image_url}
                                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                                placeholder="https://example.com/banner.jpg"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Secondary Image (Optional)</Label>
                              <Input
                                value={formData.secondary_image_url}
                                onChange={(e) => setFormData({ ...formData, secondary_image_url: e.target.value })}
                                placeholder="https://example.com/banner2.jpg"
                              />
                            </div>
                          </div>
                        </div>

                        <Separator />
                        <div className="space-y-4">
                          <h4 className="font-medium flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            Display Schedule
                          </h4>
                          <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                              <Label>Start Date</Label>
                              <Input
                                type="date"
                                value={formData.display_start}
                                onChange={(e) => setFormData({ ...formData, display_start: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>End Date</Label>
                              <Input
                                type="date"
                                value={formData.display_end}
                                onChange={(e) => setFormData({ ...formData, display_end: e.target.value })}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Duration (seconds)</Label>
                              <Input
                                type="number"
                                min={3}
                                max={60}
                                value={formData.popup_duration}
                                onChange={(e) => setFormData({ ...formData, popup_duration: parseInt(e.target.value) || 5 })}
                              />
                            </div>
                          </div>
                        </div>

                        <Separator />
                        <div className="space-y-4">
                          <h4 className="font-medium flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            Target Audience
                          </h4>
                          
                          <Collapsible open={statesOpen} onOpenChange={setStatesOpen}>
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <Label>Target States</Label>
                                <CollapsibleTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    {formData.target_states.length === 0 
                                      ? "All States" 
                                      : `${formData.target_states.length} selected`}
                                    <ChevronDown className="h-4 w-4 ml-1" />
                                  </Button>
                                </CollapsibleTrigger>
                              </div>
                              <CollapsibleContent>
                                <div className="border rounded-lg p-3 space-y-2 max-h-48 overflow-y-auto">
                                  <div className="flex items-center space-x-2 pb-2 border-b">
                                    <Checkbox 
                                      id="select-all-states"
                                      checked={formData.target_states.length === INDIAN_STATES.length}
                                      onCheckedChange={handleSelectAllStates}
                                    />
                                    <label htmlFor="select-all-states" className="text-sm font-medium cursor-pointer">
                                      Select All States
                                    </label>
                                  </div>
                                  <div className="grid grid-cols-2 gap-2">
                                    {INDIAN_STATES.map((state) => (
                                      <div key={state} className="flex items-center space-x-2">
                                        <Checkbox
                                          id={state}
                                          checked={formData.target_states.includes(state)}
                                          onCheckedChange={() => handleStateToggle(state)}
                                        />
                                        <label htmlFor={state} className="text-sm cursor-pointer">
                                          {state}
                                        </label>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </CollapsibleContent>
                            </div>
                          </Collapsible>

                          <div className="space-y-2">
                            <Label>Target Pincodes (comma-separated)</Label>
                            <Input
                              value={formData.target_pincodes}
                              onChange={(e) => setFormData({ ...formData, target_pincodes: e.target.value })}
                              placeholder="110001, 400001, 560001... (leave empty for all)"
                            />
                            <p className="text-xs text-muted-foreground">
                              Leave empty to show to all pincodes
                            </p>
                          </div>
                        </div>

                        <Separator />
                        <div className="space-y-4">
                          <h4 className="font-medium flex items-center gap-2">
                            <Sparkles className="h-4 w-4" />
                            Effects
                          </h4>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>Popup Type</Label>
                              <Select
                                value={formData.notification_type}
                                onValueChange={(value) => setFormData({ ...formData, notification_type: value })}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="standard">Standard</SelectItem>
                                  <SelectItem value="celebration">Celebration 🎉</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label>Show Confetti & Emojis</Label>
                              <div className="flex items-center h-10">
                                <Switch
                                  checked={formData.show_effects}
                                  onCheckedChange={(checked) => setFormData({ ...formData, show_effects: checked })}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </>
                    )}

                    <div className="space-y-2">
                      <Label>Message Body</Label>
                      <Textarea
                        value={formData.body}
                        onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                        placeholder="Use {{variable}} for dynamic content"
                        rows={4}
                      />
                      <p className="text-xs text-muted-foreground">
                        Variables: {"{{name}}"}, {"{{email}}"}, {"{{amount}}"}, {"{{order_id}}"}
                      </p>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={() => createMutation.mutate(formData)}
                      disabled={createMutation.isPending || !formData.name || !formData.body}
                    >
                      {createMutation.isPending ? "Creating..." : "Create Template"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {/* Templates Table */}
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead>Target</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {templatesLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          Loading templates...
                        </TableCell>
                      </TableRow>
                    ) : filteredTemplates.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          No templates found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredTemplates.map((template: any) => (
                        <TableRow key={template.id}>
                          <TableCell className="font-medium">{template.name}</TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`${channelStyles[template.channel]} flex items-center gap-1 w-fit`}
                            >
                              {channelIcons[template.channel]}
                              <span className="capitalize">{template.channel}</span>
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {template.channel === "popup" ? (
                              <span className="text-xs text-muted-foreground">
                                {template.target_states?.length > 0 
                                  ? `${template.target_states.length} states` 
                                  : "All"}
                              </span>
                            ) : "-"}
                          </TableCell>
                          <TableCell>
                            <Switch
                              checked={template.is_active}
                              onCheckedChange={(checked) => 
                                toggleActiveMutation.mutate({ id: template.id, is_active: checked })
                              }
                            />
                          </TableCell>
                          <TableCell>
                            {format(new Date(template.created_at), "dd MMM yyyy")}
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onClick={() => deleteMutation.mutate(template.id)}
                                >
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="logs">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Channel</TableHead>
                      <TableHead>Recipient</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logsLoading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">
                          Loading logs...
                        </TableCell>
                      </TableRow>
                    ) : logs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">
                          No notification logs found
                        </TableCell>
                      </TableRow>
                    ) : (
                      logs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell>
                            {format(new Date(log.created_at), "dd MMM yyyy HH:mm")}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`${channelStyles[log.channel] || ""} flex items-center gap-1 w-fit`}
                            >
                              {channelIcons[log.channel]}
                              <span className="capitalize">{log.channel}</span>
                            </Badge>
                          </TableCell>
                          <TableCell>{log.recipient_address}</TableCell>
                          <TableCell>{log.subject || "-"}</TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={statusStyles[log.status]}
                            >
                              {log.status === "sent" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                              {log.status === "failed" && <XCircle className="h-3 w-3 mr-1" />}
                              {log.status === "pending" && <Clock className="h-3 w-3 mr-1" />}
                              <span className="capitalize">{log.status}</span>
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
