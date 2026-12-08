import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { PlayIcon } from "lucide-react";
import { useState } from "react";

import { PageLayout } from "@/components/page-layout";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { trpc } from "@/utils/trpc";

const DEFAULT_QUERY = "await db.matches.count({ where: { target: { gte: 100 } } });";

const formatCellValue = (value: string | number | boolean | null): string => {
	if (value === null) {
		return "NULL";
	}

	return String(value);
};

export const Route = createFileRoute("/_admin/sql-editor")({
	component: () => {
		const [query, setQuery] = useState(DEFAULT_QUERY);

		const runQueryMutation = useMutation(trpc.admin.runQuery.mutationOptions());

		const handleRunQuery = () => {
			const trimmed = query.trim();

			if (!trimmed || runQueryMutation.isPending) {
				return;
			}

			runQueryMutation.mutate({ query: trimmed });
		};

		const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
			if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
				event.preventDefault();
				handleRunQuery();
			}
		};

		const result = runQueryMutation.data;

		return (
			<PageLayout
				title="SQL Editor"
				headerRight={
					<div className="flex items-center md:justify-end">
						<Button disabled={runQueryMutation.isPending || !query.trim()} onClick={handleRunQuery}>
							{runQueryMutation.isPending ? <Spinner /> : <PlayIcon />}
							{runQueryMutation.isPending ? "Running..." : "Run Query"}
						</Button>
					</div>
				}
			>
				<textarea
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					onKeyDown={handleKeyDown}
					rows={6}
					spellCheck={false}
					placeholder="await db.batters.count()"
					aria-label="Prisma query"
					className="w-full resize-y squircle border border-input bg-background p-3 font-mono text-xs leading-relaxed text-foreground outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
				/>

				{runQueryMutation.error && (
					<pre className="overflow-x-auto squircle border border-destructive/30 bg-destructive/5 p-3 font-mono text-xs whitespace-pre-wrap text-destructive">
						{runQueryMutation.error.message}
					</pre>
				)}

				{result && result.kind === "json" && (
					<div className="space-y-2">
						<p className="text-xs text-muted-foreground">{result.durationMs}ms</p>
						<pre className="overflow-x-auto squircle border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed text-foreground">
							{result.value}
						</pre>
					</div>
				)}

				{result && result.kind === "table" && (
					<div className="space-y-2">
						<p className="text-xs text-muted-foreground">
							{result.truncated
								? `Showing ${result.rowCount} of ${result.totalRowCount} rows · ${result.durationMs}ms`
								: `${result.rowCount} ${result.rowCount === 1 ? "row" : "rows"} · ${result.durationMs}ms`}
						</p>
						<Table>
							<TableHeader>
								<TableRow>
									{result.columns.map((column) => (
										<TableHead key={column}>{column}</TableHead>
									))}
								</TableRow>
							</TableHeader>
							<TableBody>
								{result.rows.map((row, rowIndex) => (
									<TableRow key={rowIndex}>
										{result.columns.map((column) => {
											const cellValue = row[column] ?? null;

											return (
												<TableCell key={column}>
													{cellValue === null ? <span className="text-muted-foreground italic">NULL</span> : formatCellValue(cellValue)}
												</TableCell>
											);
										})}
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>
				)}
			</PageLayout>
		);
	},
});
