import {
  LayoutDashboard,
  Users,
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  FileText,
  Mail,
  Wallet,
  Settings,
  Moon,
  Sun,
  LogOut,
  UserCircle,
  BookUser,
  FolderKanban,
  ListTodo,
  CheckSquare,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import logo from "@/assets/techzaa-logo.webp";

const adminMenuItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Employees", url: "/employees", icon: Users },
  { title: "Departments", url: "/departments", icon: Building2 },
  { title: "Directory", url: "/directory", icon: BookUser },
  { title: "Projects", url: "/projects", icon: FolderKanban },
  { title: "Tasks", url: "/tasks", icon: ListTodo },
  { title: "My Tasks", url: "/my-tasks", icon: CheckSquare },
  { title: "Attendance", url: "/attendance", icon: CalendarCheck },
  { title: "Leave Requests", url: "/leave", icon: CalendarOff },
  { title: "Holidays & Shifts", url: "/holidays", icon: CalendarDays },
  { title: "Payroll", url: "/payroll", icon: Wallet },
  { title: "Reports", url: "/reports", icon: BarChart3 },
  { title: "Offer Letters", url: "/offer-letters", icon: FileText },
  { title: "Events / Emails", url: "/events", icon: Mail },
  { title: "Settings", url: "/settings", icon: Settings },
];

const employeeMenuItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Projects", url: "/projects", icon: FolderKanban },
  { title: "My Tasks", url: "/my-tasks", icon: CheckSquare },
  { title: "Directory", url: "/directory", icon: BookUser },
  { title: "My Attendance", url: "/my-attendance", icon: CalendarCheck },
  { title: "Leave Requests", url: "/leave", icon: CalendarOff },
  { title: "Holidays", url: "/holidays", icon: CalendarDays },
  { title: "My Payslips", url: "/payroll", icon: Wallet },
  { title: "My Profile", url: "/my-profile", icon: UserCircle },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { theme, toggleTheme } = useTheme();
  const { isAdmin, role, signOut } = useAuth();

  const menuItems = isAdmin ? adminMenuItems : employeeMenuItems;

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="px-4 py-6">
            {!collapsed ? (
              <img src={logo} alt="PeopleDesk Logo" className="h-8 object-contain" />
            ) : (
              <span className="font-display text-lg font-bold text-foreground">P</span>
            )}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === "/"}
                      className="hover:bg-accent/50"
                      activeClassName="bg-accent text-accent-foreground font-medium"
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-3 space-y-1">
        {!collapsed && role && (
          <div className="px-2 pb-1">
            <Badge variant={isAdmin ? "default" : "secondary"} className="capitalize">
              {role}
            </Badge>
          </div>
        )}
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "default"}
          onClick={toggleTheme}
          className="w-full justify-start"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {!collapsed && <span className="ml-2">{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>}
        </Button>
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "default"}
          onClick={signOut}
          className="w-full justify-start text-destructive hover:text-destructive"
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span className="ml-2">Sign Out</span>}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
