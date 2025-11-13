import type { ReactNode } from "react";
import { Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";

interface AuthLayoutProps {
        title: string;
        subtitle?: string;
        children: ReactNode;
        footer?: ReactNode;
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
        return (
                <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-background via-background to-muted px-4 py-12">
                        <div className="mb-8 flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                                        <Shield className="h-6 w-6 text-primary" />
                                </div>
                                <div>
                                        <p className="text-sm font-medium text-muted-foreground">Welcome to</p>
                                        <h1 className="text-xl font-bold">ccflare dashboard</h1>
                                </div>
                        </div>

                        <Card className="w-full max-w-md shadow-lg">
                                <CardHeader className="text-center">
                                        <CardTitle className="text-2xl font-semibold">{title}</CardTitle>
                                        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
                                </CardHeader>
                                <CardContent className="space-y-6">{children}</CardContent>
                        </Card>

                        {footer && <div className="mt-6 text-sm text-muted-foreground">{footer}</div>}
                </div>
        );
}
