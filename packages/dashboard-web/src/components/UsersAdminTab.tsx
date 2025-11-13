import { formatDistanceToNow } from "date-fns";
import { DollarSign, Edit3, Layers, UserCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../contexts/auth-context";
import {
        useAdminUsers,
        useUpdateUserActivation,
        useUpdateUserAllowance,
        useUserUsage,
} from "../hooks/queries";
import type { AllowanceConfig, AdminUserSummary } from "../api";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import {
        Dialog,
        DialogContent,
        DialogFooter,
        DialogHeader,
        DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Skeleton } from "./ui/skeleton";
import { Switch } from "./ui/switch";

const RANGES = [
        { value: "7d", label: "Last 7 days" },
        { value: "30d", label: "Last 30 days" },
        { value: "90d", label: "Last 90 days" },
];

const currencyFormatter = new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat(undefined, {
        maximumFractionDigits: 0,
});

export function UsersAdminTab() {
        const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
        const [range, setRange] = useState<string>("30d");
        const [editingUser, setEditingUser] = useState<AdminUserSummary | null>(null);
        const [allowanceDraft, setAllowanceDraft] = useState<AllowanceDraft>({
                monthlyCostUsd: "",
                monthlyRequests: "",
                monthlyTokens: "",
        });

        const { updateAllowanceLocally } = useAuth();
        const { data, isLoading, isError } = useAdminUsers();
        const { data: usage, isFetching: usageLoading } = useUserUsage(selectedUserId ?? "", range);
        const updateActivation = useUpdateUserActivation();
        const updateAllowance = useUpdateUserAllowance();

        useEffect(() => {
                if (!selectedUserId && data?.users?.length) {
                        setSelectedUserId(data.users[0].id);
                }
        }, [data, selectedUserId]);

        const selectedUser = useMemo(
                () => data?.users.find((user) => user.id === selectedUserId) ?? null,
                [data, selectedUserId],
        );

        const handleToggleActivation = (user: AdminUserSummary, active: boolean) => {
                updateActivation.mutate({ targetUserId: user.id, active });
        };

        const openAllowanceDialog = (user: AdminUserSummary) => {
                setEditingUser(user);
                setAllowanceDraft({
                        monthlyCostUsd: valueToDraft(user.allowance?.monthlyCostUsd),
                        monthlyRequests: valueToDraft(user.allowance?.monthlyRequests),
                        monthlyTokens: valueToDraft(user.allowance?.monthlyTokens),
                });
        };

        const handleSaveAllowance = async () => {
                if (!editingUser) return;

                const allowance = buildAllowanceFromDraft(allowanceDraft);
                await updateAllowance.mutateAsync({
                        targetUserId: editingUser.id,
                        allowance,
                });
                updateAllowanceLocally(editingUser.id, Object.keys(allowance).length ? allowance : null);
                setEditingUser(null);
        };

        const usageHistory = usage?.history ?? [];

        return (
                <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                        <Card className="overflow-hidden">
                                <CardHeader className="flex flex-col gap-2 border-b bg-muted/40 md:flex-row md:items-center md:justify-between">
                                        <div>
                                                <CardTitle>User Directory</CardTitle>
                                                <p className="text-sm text-muted-foreground">
                                                        Manage account access, allowances, and review individual usage.
                                                </p>
                                        </div>
                                </CardHeader>
                                <CardContent className="p-0">
                                        {isLoading ? (
                                                <div className="space-y-2 p-6">
                                                        <Skeleton className="h-10 w-full" />
                                                        <Skeleton className="h-10 w-full" />
                                                        <Skeleton className="h-10 w-2/3" />
                                                </div>
                                        ) : isError ? (
                                                <div className="p-6 text-sm text-destructive">
                                                        Unable to load users. Please try again later.
                                                </div>
                                        ) : !data?.users.length ? (
                                                <div className="p-6 text-sm text-muted-foreground">
                                                        No users have been provisioned yet.
                                                </div>
                                        ) : (
                                                <div className="divide-y">
                                                        {data.users.map((user) => {
                                                                const isSelected = user.id === selectedUserId;
                                                                return (
                                                                        <button
                                                                                key={user.id}
                                                                                type="button"
                                                                                onClick={() => setSelectedUserId(user.id)}
                                                                                className={`w-full text-left transition-colors ${
                                                                                        isSelected
                                                                                                ? "bg-primary/10"
                                                                                                : "hover:bg-muted"
                                                                                }`}
                                                                        >
                                                                                <div className="flex flex-col gap-3 px-6 py-4 md:flex-row md:items-center md:justify-between">
                                                                                        <div>
                                                                                                <div className="flex items-center gap-2">
                                                                                                        <p className="font-medium">
                                                                                                                {user.email}
                                                                                                        </p>
                                                                                                        <Badge variant={user.role === "admin" ? "warning" : "secondary"}>
                                                                                                                {user.role === "admin" ? "Admin" : "User"}
                                                                                                        </Badge>
                                                                                                        <Badge variant={user.active ? "success" : "destructive"}>
                                                                                                                {user.active ? "Active" : "Suspended"}
                                                                                                        </Badge>
                                                                                                </div>
                                                                                                <div className="mt-1 text-xs text-muted-foreground">
                                                                                                        Joined {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true })}
                                                                                                        {user.lastLoginAt
                                                                                                                ? ` • Last seen ${formatDistanceToNow(new Date(user.lastLoginAt), {
                                                                                                                          addSuffix: true,
                                                                                                                  })}`
                                                                                                                : ""}
                                                                                                </div>
                                                                                                {user.usage && (
                                                                                                        <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                                                                                                                <span>
                                                                                                                        {numberFormatter.format(
                                                                                                                                user.usage.requestsThisMonth ?? 0,
                                                                                                                        )}{" "}
                                                                                                                        requests this month
                                                                                                                </span>
                                                                                                                <span>
                                                                                                                        {currencyFormatter.format(
                                                                                                                                user.usage.costUsdThisMonth ?? 0,
                                                                                                                        )}{" "}
                                                                                                                        spent this month
                                                                                                                </span>
                                                                                                        </div>
                                                                                                )}
                                                                                        </div>
                                                                                        <div className="flex items-center gap-3">
                                                                                                <Switch
                                                                                                        checked={user.active}
                                                                                                        onCheckedChange={(value) => handleToggleActivation(user, value)}
                                                                                                        aria-label={`Toggle activation for ${user.email}`}
                                                                                                />
                                                                                                <Button
                                                                                                        variant="outline"
                                                                                                        size="sm"
                                                                                                        onClick={(event) => {
                                                                                                                event.stopPropagation();
                                                                                                                openAllowanceDialog(user);
                                                                                                        }}
                                                                                                        className="gap-2"
                                                                                                >
                                                                                                        <Edit3 className="h-4 w-4" />
                                                                                                        Allowance
                                                                                                </Button>
                                                                                        </div>
                                                                                </div>
                                                                        </button>
                                                                );
                                                        })}
                                                </div>
                                        )}
                                </CardContent>
                        </Card>

                        <Card className="flex flex-col">
                                <CardHeader className="flex flex-col gap-4 border-b bg-muted/40">
                                        <div className="flex items-center justify-between gap-4">
                                                <CardTitle>Usage Detail</CardTitle>
                                                <Select value={range} onValueChange={setRange}>
                                                        <SelectTrigger className="w-44">
                                                                <SelectValue placeholder="Select range" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                                {RANGES.map((option) => (
                                                                        <SelectItem key={option.value} value={option.value}>
                                                                                {option.label}
                                                                        </SelectItem>
                                                                ))}
                                                        </SelectContent>
                                                </Select>
                                        </div>
                                        <div>
                                                {selectedUser ? (
                                                        <div className="flex flex-col gap-1">
                                                                <p className="font-medium">{selectedUser.email}</p>
                                                                <p className="text-xs text-muted-foreground">
                                                                        {selectedUser.role === "admin"
                                                                                ? "Administrator"
                                                                                : "Standard user"}
                                                                </p>
                                                        </div>
                                                ) : (
                                                        <p className="text-sm text-muted-foreground">
                                                                Select a user to inspect their activity.
                                                        </p>
                                                )}
                                        </div>
                                </CardHeader>
                                <CardContent className="flex-1 overflow-y-auto">
                                        {usageLoading ? (
                                                <div className="space-y-2">
                                                        <Skeleton className="h-8 w-full" />
                                                        <Skeleton className="h-8 w-full" />
                                                        <Skeleton className="h-8 w-3/4" />
                                                </div>
                                        ) : !selectedUser ? (
                                                <p className="text-sm text-muted-foreground">
                                                        Choose a user from the directory to view usage details.
                                                </p>
                                        ) : usageHistory.length === 0 ? (
                                                <p className="text-sm text-muted-foreground">
                                                        No usage recorded for this period.
                                                </p>
                                        ) : (
                                                <div className="space-y-3">
                                                        {usageHistory.map((entry) => (
                                                                <div
                                                                        key={entry.ts}
                                                                        className="rounded-lg border bg-card/60 p-4 shadow-sm"
                                                                >
                                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                                                <div className="font-medium">
                                                                                        Window starting {new Date(entry.ts).toLocaleString()}
                                                                                </div>
                                                                                <div className="flex flex-wrap gap-2 text-xs">
                                                                                        <Chip icon={<UserCheck className="h-3.5 w-3.5" />}>
                                                                                                {numberFormatter.format(entry.requests)} requests
                                                                                        </Chip>
                                                                                        <Chip icon={<Layers className="h-3.5 w-3.5" />}>
                                                                                                {numberFormatter.format(entry.tokensIn)} tokens in
                                                                                        </Chip>
                                                                                        <Chip icon={<Layers className="h-3.5 w-3.5" />}>
                                                                                                {numberFormatter.format(entry.tokensOut)} tokens out
                                                                                        </Chip>
                                                                                        <Chip icon={<DollarSign className="h-3.5 w-3.5" />}>
                                                                                                {currencyFormatter.format(entry.costUsd)}
                                                                                        </Chip>
                                                                                </div>
                                                                        </div>
                                                                </div>
                                                        ))}
                                                </div>
                                        )}
                                </CardContent>
                        </Card>

                        <AllowanceDialog
                                user={editingUser}
                                draft={allowanceDraft}
                                onChange={setAllowanceDraft}
                                onClose={() => setEditingUser(null)}
                                onSave={handleSaveAllowance}
                                isSaving={updateAllowance.isPending}
                        />
                </div>
        );
}

interface AllowanceDraft {
        monthlyRequests: string;
        monthlyTokens: string;
        monthlyCostUsd: string;
}

function valueToDraft(value: number | undefined): string {
        return value != null ? String(value) : "";
}

function buildAllowanceFromDraft(draft: AllowanceDraft): AllowanceConfig {
        const allowance: AllowanceConfig = {};
        const requests = parseInt(draft.monthlyRequests, 10);
        if (!Number.isNaN(requests)) allowance.monthlyRequests = requests;

        const tokens = parseInt(draft.monthlyTokens, 10);
        if (!Number.isNaN(tokens)) allowance.monthlyTokens = tokens;

        const cost = Number.parseFloat(draft.monthlyCostUsd);
        if (!Number.isNaN(cost)) allowance.monthlyCostUsd = cost;

        return allowance;
}

function Chip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
        return (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1">
                        {icon}
                        <span>{children}</span>
                </span>
        );
}

function AllowanceDialog({
        user,
        draft,
        onChange,
        onClose,
        onSave,
        isSaving,
}: {
        user: AdminUserSummary | null;
        draft: AllowanceDraft;
        onChange: (draft: AllowanceDraft) => void;
        onClose: () => void;
        onSave: () => void;
        isSaving: boolean;
}) {
        const handleOpenChange = (open: boolean) => {
                if (!open) {
                        onClose();
                }
        };

        const updateDraft = (key: keyof AllowanceDraft, value: string) => {
                onChange({ ...draft, [key]: value });
        };

        return (
                <Dialog open={Boolean(user)} onOpenChange={handleOpenChange}>
                        <DialogContent className="sm:max-w-md">
                                <DialogHeader>
                                        <DialogTitle>Edit Allowance</DialogTitle>
                                </DialogHeader>
                                {user ? (
                                        <div className="space-y-4">
                                                <p className="text-sm text-muted-foreground">
                                                        Leave fields empty for unlimited usage. Updates take effect immediately.
                                                </p>
                                                <div className="space-y-3">
                                                        <Input
                                                                type="number"
                                                                inputMode="numeric"
                                                                placeholder="Monthly requests"
                                                                value={draft.monthlyRequests}
                                                                onChange={(event) => updateDraft("monthlyRequests", event.target.value)}
                                                        />
                                                        <Input
                                                                type="number"
                                                                inputMode="numeric"
                                                                placeholder="Monthly tokens"
                                                                value={draft.monthlyTokens}
                                                                onChange={(event) => updateDraft("monthlyTokens", event.target.value)}
                                                        />
                                                        <Input
                                                                type="number"
                                                                inputMode="decimal"
                                                                placeholder="Monthly cost (USD)"
                                                                value={draft.monthlyCostUsd}
                                                                onChange={(event) => updateDraft("monthlyCostUsd", event.target.value)}
                                                        />
                                                </div>
                                        </div>
                                ) : null}
                                <DialogFooter className="mt-6 flex justify-end gap-2">
                                        <Button variant="outline" onClick={onClose} disabled={isSaving}>
                                                Cancel
                                        </Button>
                                        <Button onClick={onSave} disabled={isSaving}>
                                                {isSaving ? "Saving..." : "Save"}
                                        </Button>
                                </DialogFooter>
                        </DialogContent>
                </Dialog>
        );
}
