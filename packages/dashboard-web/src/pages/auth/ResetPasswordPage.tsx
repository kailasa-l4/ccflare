import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../contexts/auth-context";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { AuthLayout } from "./AuthLayout";

export function ResetPasswordPage() {
        const navigate = useNavigate();
        const [searchParams] = useSearchParams();
        const token = searchParams.get("token");
        const isConfirm = Boolean(token);

        const { requestPasswordReset, resetPassword } = useAuth();

        const [email, setEmail] = useState("");
        const [password, setPassword] = useState("");
        const [confirmPassword, setConfirmPassword] = useState("");
        const [status, setStatus] = useState<string | null>(null);
        const [error, setError] = useState<string | null>(null);
        const [isSubmitting, setIsSubmitting] = useState(false);

        const handleRequest = async (event: React.FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                setError(null);
                setStatus(null);
                setIsSubmitting(true);
                try {
                        const response = await requestPasswordReset({ email });
                        setStatus(response.message);
                } catch (err) {
                        const message = err instanceof Error ? err.message : "Unable to send reset email.";
                        setError(message);
                } finally {
                        setIsSubmitting(false);
                }
        };

        const handleConfirm = async (event: React.FormEvent<HTMLFormElement>) => {
                event.preventDefault();
                if (password !== confirmPassword) {
                        setError("Passwords do not match");
                        return;
                }
                setError(null);
                setStatus(null);
                setIsSubmitting(true);
                try {
                        const response = await resetPassword({ token: token ?? "", password, confirmPassword });
                        setStatus(response.message);
                        setTimeout(() => navigate("/login"), 1500);
                } catch (err) {
                        const message = err instanceof Error ? err.message : "Unable to reset password.";
                        setError(message);
                } finally {
                        setIsSubmitting(false);
                }
        };

        if (isConfirm) {
                return (
                        <AuthLayout
                                title="Set a new password"
                                subtitle="Enter your new password to regain access"
                        >
                                <form className="space-y-4" onSubmit={handleConfirm}>
                                        <div className="space-y-2">
                                                <Label htmlFor="password">New password</Label>
                                                <Input
                                                        id="password"
                                                        type="password"
                                                        autoComplete="new-password"
                                                        required
                                                        value={password}
                                                        onChange={(event) => setPassword(event.target.value)}
                                                />
                                        </div>
                                        <div className="space-y-2">
                                                <Label htmlFor="confirm-password">Confirm password</Label>
                                                <Input
                                                        id="confirm-password"
                                                        type="password"
                                                        autoComplete="new-password"
                                                        required
                                                        value={confirmPassword}
                                                        onChange={(event) => setConfirmPassword(event.target.value)}
                                                />
                                        </div>
                                        {status && <p className="text-sm text-primary">{status}</p>}
                                        {error && <p className="text-sm text-destructive">{error}</p>}
                                        <Button className="w-full" type="submit" disabled={isSubmitting}>
                                                {isSubmitting ? "Saving..." : "Update password"}
                                        </Button>
                                </form>
                        </AuthLayout>
                );
        }

        return (
                <AuthLayout
                        title="Reset your password"
                        subtitle="We&apos;ll email you a secure reset link"
                        footer={
                                <span>
                                        Remembered your password?{" "}
                                        <Link to="/login" className="text-primary hover:underline">
                                                Sign in
                                        </Link>
                                </span>
                        }
                >
                        <form className="space-y-4" onSubmit={handleRequest}>
                                <div className="space-y-2">
                                        <Label htmlFor="email">Email</Label>
                                        <Input
                                                id="email"
                                                type="email"
                                                autoComplete="email"
                                                required
                                                value={email}
                                                onChange={(event) => setEmail(event.target.value)}
                                        />
                                </div>
                                {status && <p className="text-sm text-primary">{status}</p>}
                                {error && <p className="text-sm text-destructive">{error}</p>}
                                <Button className="w-full" type="submit" disabled={isSubmitting}>
                                        {isSubmitting ? "Sending reset email..." : "Send reset link"}
                                </Button>
                        </form>
                </AuthLayout>
        );
}
