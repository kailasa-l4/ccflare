import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/auth-context";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { AuthLayout } from "./AuthLayout";

export function RegisterPage() {
        const navigate = useNavigate();
        const { register } = useAuth();
        const [form, setForm] = useState({
                email: "",
                name: "",
                password: "",
                confirmPassword: "",
                inviteCode: "",
        });
        const [error, setError] = useState<string | null>(null);
        const [isSubmitting, setIsSubmitting] = useState(false);

        const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                if (form.password !== form.confirmPassword) {
                        setError("Passwords do not match");
                        return;
                }
                setIsSubmitting(true);
                setError(null);
                try {
                        await register(form);
                        navigate("/");
                } catch (err) {
                        const message = err instanceof Error ? err.message : "Unable to register. Please try again.";
                        setError(message);
                } finally {
                        setIsSubmitting(false);
                }
        };

        return (
                <AuthLayout
                        title="Create your account"
                        subtitle="Join your organization on ccflare"
                        footer={
                                <span>
                                        Already have an account?{" "}
                                        <Link to="/login" className="text-primary hover:underline">
                                                Sign in
                                        </Link>
                                </span>
                        }
                >
                        <form className="space-y-4" onSubmit={handleSubmit}>
                                <div className="space-y-2">
                                        <Label htmlFor="name">Name</Label>
                                        <Input
                                                id="name"
                                                value={form.name}
                                                onChange={(event) => setForm({ ...form, name: event.target.value })}
                                                placeholder="How should we address you?"
                                        />
                                </div>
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
                                                autoComplete="new-password"
                                                required
                                                value={form.password}
                                                onChange={(event) => setForm({ ...form, password: event.target.value })}
                                        />
                                </div>
                                <div className="space-y-2">
                                        <Label htmlFor="confirm-password">Confirm password</Label>
                                        <Input
                                                id="confirm-password"
                                                type="password"
                                                autoComplete="new-password"
                                                required
                                                value={form.confirmPassword}
                                                onChange={(event) =>
                                                        setForm({ ...form, confirmPassword: event.target.value })
                                                }
                                        />
                                </div>
                                <div className="space-y-2">
                                        <Label htmlFor="invite">Invite code</Label>
                                        <Input
                                                id="invite"
                                                value={form.inviteCode}
                                                onChange={(event) => setForm({ ...form, inviteCode: event.target.value })}
                                                placeholder="Optional"
                                        />
                                </div>
                                {error && <p className="text-sm text-destructive">{error}</p>}
                                <Button className="w-full" type="submit" disabled={isSubmitting}>
                                        {isSubmitting ? "Creating account..." : "Create account"}
                                </Button>
                        </form>
                </AuthLayout>
        );
}
