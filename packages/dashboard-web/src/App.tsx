import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import {
        Activity,
        BarChart3,
        Bot,
        FileText,
        LayoutDashboard,
        ShieldCheck,
        Users,
} from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { AccountsTab } from "./components/AccountsTab";
import { AgentsTab } from "./components/AgentsTab";
import { AnalyticsTab } from "./components/AnalyticsTab";
import { LogsTab } from "./components/LogsTab";
import { MyUsageTab } from "./components/MyUsageTab";
import { Navigation, type NavItem } from "./components/navigation";
import { OverviewTab } from "./components/OverviewTab";
import { RequestsTab } from "./components/RequestsTab";
import { UsersAdminTab } from "./components/UsersAdminTab";
import { QUERY_CONFIG, REFRESH_INTERVALS } from "./constants";
import { AuthProvider, useAuth } from "./contexts/auth-context";
import { ThemeProvider } from "./contexts/theme-context";
import "./index.css";
import type { UserRole } from "./api";
import { LoginPage } from "./pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";
import { ResetPasswordPage } from "./pages/auth/ResetPasswordPage";

const queryClient = new QueryClient({
        defaultOptions: {
                queries: {
                        refetchInterval: REFRESH_INTERVALS.default,
                        staleTime: QUERY_CONFIG.staleTime,
                },
        },
});

interface AppRoute {
        path: string;
        element: ReactNode;
        title: string;
        subtitle: string;
        roles: UserRole[];
        navLabel: string;
        icon: NavItem["icon"];
}

const ROUTES: AppRoute[] = [
        {
                path: "/",
                element: <OverviewTab />,
                title: "Dashboard Overview",
                subtitle: "Monitor global performance and usage",
                roles: ["admin"],
                navLabel: "Overview",
                icon: LayoutDashboard,
        },
        {
                path: "/my-usage",
                element: <MyUsageTab />,
                title: "My Usage",
                subtitle: "Review your personal request history and token consumption",
                roles: ["admin", "user"],
                navLabel: "My Usage",
                icon: ShieldCheck,
        },
        {
                path: "/analytics",
                element: <AnalyticsTab />,
                title: "Analytics",
                subtitle: "Deep dive into your usage patterns and trends",
                roles: ["admin"],
                navLabel: "Analytics",
                icon: BarChart3,
        },
        {
                path: "/requests",
                element: <RequestsTab />,
                title: "Request History",
                subtitle: "View detailed request and response data",
                roles: ["admin"],
                navLabel: "Requests",
                icon: Activity,
        },
        {
                path: "/accounts",
                element: <AccountsTab />,
                title: "Account Management",
                subtitle: "Manage your OAuth accounts and settings",
                roles: ["admin"],
                navLabel: "Accounts",
                icon: Users,
        },
        {
                path: "/agents",
                element: <AgentsTab />,
                title: "Agent Management",
                subtitle: "Discover and manage Claude Code agents",
                roles: ["admin"],
                navLabel: "Agents",
                icon: Bot,
        },
        {
                path: "/logs",
                element: <LogsTab />,
                title: "System Logs",
                subtitle: "Real-time system logs and debugging information",
                roles: ["admin"],
                navLabel: "Logs",
                icon: FileText,
        },
        {
                path: "/users",
                element: <UsersAdminTab />,
                title: "User Administration",
                subtitle: "Manage dashboard users, allowances, and activity",
                roles: ["admin"],
                navLabel: "Users",
                icon: Users,
        },
];

export function App() {
        return (
                <QueryClientProvider client={queryClient}>
                        <AuthProvider>
                                <ThemeProvider>
                                        <AppShell />
                                </ThemeProvider>
                        </AuthProvider>
                </QueryClientProvider>
        );
}

function AppShell() {
        const { status, session } = useAuth();
        const location = useLocation();

        const role: UserRole | undefined = session?.user.role;

        const availableRoutes = useMemo(() => {
                if (!role) return [];
                return ROUTES.filter((route) => route.roles.includes(role));
        }, [role]);

        if (status === "loading") {
                return (
                        <div className="flex min-h-screen items-center justify-center bg-background">
                                <div className="text-sm text-muted-foreground">Loading your session…</div>
                        </div>
                );
        }

        if (status === "unauthenticated") {
                return <AuthScreens />;
        }

        const defaultRoute = availableRoutes[0] ?? ROUTES.find((route) => route.path === "/my-usage") ?? ROUTES[0];
        const currentRoute =
                availableRoutes.find((route) => route.path === location.pathname) ?? defaultRoute;

        const navItems: NavItem[] = availableRoutes.map(({ path, navLabel, icon }) => ({
                path,
                label: navLabel,
                icon,
        }));

        return (
                <div className="min-h-screen bg-background">
                        <Navigation items={navItems} />
                        <main className="lg:pl-64">
                                <div className="h-16 lg:hidden" />
                                <div className="p-4 md:p-6 lg:p-8 max-w-[1600px] mx-auto">
                                        <div className="mb-8">
                                                <h1 className="text-3xl font-bold gradient-text">{currentRoute.title}</h1>
                                                <p className="text-muted-foreground mt-2">{currentRoute.subtitle}</p>
                                        </div>
                                        <div className="animate-in fade-in-0 duration-200">
                                                <Routes>
                                                        {availableRoutes.map((route) => (
                                                                <Route
                                                                        key={route.path}
                                                                        path={route.path}
                                                                        element={route.element}
                                                                />
                                                        ))}
                                                        <Route
                                                                path="*"
                                                                element={<Navigate to={defaultRoute.path} replace />}
                                                        />
                                                </Routes>
                                        </div>
                                </div>
                        </main>
                </div>
        );
}

function AuthScreens() {
        return (
                <Routes>
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />
                        <Route path="/reset" element={<ResetPasswordPage />} />
                        <Route path="*" element={<Navigate to="/login" replace />} />
                </Routes>
        );
}
