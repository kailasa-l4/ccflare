import { format } from "date-fns";
import { Activity, DollarSign, Gauge, Layers } from "lucide-react";
import { useMemo, useState } from "react";
import { useMyUsage } from "../hooks/queries";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Skeleton } from "./ui/skeleton";

const RANGES = [
        { value: "24h", label: "Last 24 hours" },
        { value: "7d", label: "Last 7 days" },
        { value: "30d", label: "Last 30 days" },
        { value: "90d", label: "Last 90 days" },
];

const numberFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const tokenFormatter = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const currencyFormatter = new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 2,
});

export function MyUsageTab() {
        const [range, setRange] = useState<string>("30d");
        const { data, isLoading, isError } = useMyUsage(range);

        const headline = useMemo(() => {
                if (!data) {
                        return {
                                requests: 0,
                                tokensIn: 0,
                                tokensOut: 0,
                                costUsd: 0,
                        };
                }

                return {
                        requests: data.totalRequests,
                        tokensIn: data.totalTokensIn,
                        tokensOut: data.totalTokensOut,
                        costUsd: data.totalCostUsd,
                };
        }, [data]);

        const history = useMemo(() => data?.history ?? [], [data]);

        return (
                <div className="space-y-6">
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                                <div>
                                        <h2 className="text-2xl font-semibold">My Usage</h2>
                                        <p className="text-muted-foreground">
                                                Track your personal request history, token consumption, and cost trends.
                                        </p>
                                </div>
                                <Select value={range} onValueChange={setRange}>
                                        <SelectTrigger className="w-48">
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

                        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                                <SummaryCard
                                        title="Requests"
                                        icon={<Activity className="h-5 w-5 text-primary" />}
                                        value={numberFormatter.format(headline.requests)}
                                />
                                <SummaryCard
                                        title="Input Tokens"
                                        icon={<Layers className="h-5 w-5 text-primary" />}
                                        value={tokenFormatter.format(headline.tokensIn)}
                                />
                                <SummaryCard
                                        title="Output Tokens"
                                        icon={<Gauge className="h-5 w-5 text-primary" />}
                                        value={tokenFormatter.format(headline.tokensOut)}
                                />
                                <SummaryCard
                                        title="Estimated Cost"
                                        icon={<DollarSign className="h-5 w-5 text-primary" />}
                                        value={currencyFormatter.format(headline.costUsd)}
                                />
                        </div>

                        <Card>
                                <CardHeader>
                                        <CardTitle>Usage History</CardTitle>
                                </CardHeader>
                                <CardContent>
                                        {isLoading ? (
                                                <LoadingState />
                                        ) : isError ? (
                                                <p className="text-sm text-destructive">
                                                        We couldn&apos;t load your usage history. Please try again in a moment.
                                                </p>
                                        ) : history.length === 0 ? (
                                                <p className="text-sm text-muted-foreground">
                                                        No usage data available for this time range.
                                                </p>
                                        ) : (
                                                <div className="overflow-x-auto">
                                                        <table className="w-full min-w-[640px] text-sm">
                                                                <thead className="text-left text-muted-foreground">
                                                                        <tr className="border-b">
                                                                                <th className="py-3 font-medium">Window</th>
                                                                                <th className="py-3 font-medium">Requests</th>
                                                                                <th className="py-3 font-medium">Tokens In</th>
                                                                                <th className="py-3 font-medium">Tokens Out</th>
                                                                                <th className="py-3 font-medium">Cost</th>
                                                                        </tr>
                                                                </thead>
                                                                <tbody>
                                                                        {history.map((entry) => (
                                                                                <tr key={entry.ts} className="border-b last:border-none">
                                                                                        <td className="py-3">
                                                                                                {format(new Date(entry.ts), "PPpp")}
                                                                                        </td>
                                                                                        <td className="py-3">
                                                                                                {numberFormatter.format(entry.requests)}
                                                                                        </td>
                                                                                        <td className="py-3">
                                                                                                {tokenFormatter.format(entry.tokensIn)}
                                                                                        </td>
                                                                                        <td className="py-3">
                                                                                                {tokenFormatter.format(entry.tokensOut)}
                                                                                        </td>
                                                                                        <td className="py-3">
                                                                                                {currencyFormatter.format(entry.costUsd)}
                                                                                        </td>
                                                                                </tr>
                                                                        ))}
                                                                </tbody>
                                                        </table>
                                                </div>
                                        )}
                                </CardContent>
                        </Card>
                </div>
        );
}

function SummaryCard({
        title,
        value,
        icon,
}: {
        title: string;
        value: string;
        icon: React.ReactNode;
}) {
        return (
                <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                                {icon}
                        </CardHeader>
                        <CardContent>
                                <div className="text-2xl font-semibold">{value}</div>
                        </CardContent>
                </Card>
        );
}

function LoadingState() {
        return (
                <div className="space-y-3">
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-3/4" />
                </div>
        );
}
