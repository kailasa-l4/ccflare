import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/auth-context";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { AuthLayout } from "./AuthLayout";

export function LoginPage() {
        const navigate = useNavigate();
        const { login } = useAuth();
        const [form, setForm] = useState({ email: "", password: "", remember: true });
        const [error, setError] = useState<string | null>(null);
        const [isSubmitting, setIsSubmitting] = useState(false);

        const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                setError(null);
                setIsSubmitting(true);
                try {
                        await login(form);
                        navigate("/");
                } catch (err) {
                        const message = err instanceof Error ? err.message : "Unable to log in. Please try again.";
                        setError(message);
                } finally {
                        setIsSubmitting(false);
                }
        };

        return (
                <AuthLayout
                        title="Sign in"
                        subtitle="Access your ccflare analytics and administration tools"
                        footer={
                                <span>
                                        Don&apos;t have an account?{" "}
                                        <Link to="/register" className="text-primary hover:underline">
                                                Register
                                        </Link>
                                </span>
                        }
                >
                        <form className="space-y-4" onSubmit={handleSubmit}>
                                <div className="space-y-2">
                                        <Label htmlFor="email">Email</Label>
                                        <Input
                                                id="email"
                                                type="email"
                                                autoComplete="email"
                                                required
                                                value={form.email}
                                                onChange={(event) => setForm({ ...form, email: event.target.value })}
                                        />
                                </div>
                                <div className="space-y-2">
                                        <Label htmlFor="password">Password</Label>
                                        <Input
                                                id="password"
                                                type="password"
                                                autoComplete="current-password"
                                                required
                                                value={form.password}
                                                onChange={(event) => setForm({ ...form, password: event.target.value })}
                                        />
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                        <label className="flex items-center gap-2">
                                                <input
                                                        type="checkbox"
                                                        className="h-4 w-4 rounded border"
                                                        checked={form.remember}
                                                        onChange={(event) => setForm({ ...form, remember: event.target.checked })}
                                                />
                                                <span>Remember me</span>
                                        </label>
                                        <Link to="/reset" className="text-primary hover:underline">
                                                Forgot password?
                                        </Link>
                                </div>
                                {error && <p className="text-sm text-destructive">{error}</p>}
                                <Button className="w-full" type="submit" disabled={isSubmitting}>
                                        {isSubmitting ? "Signing in..." : "Sign in"}
                                </Button>
                        </form>
                </AuthLayout>
        );
}
