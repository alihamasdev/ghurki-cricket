const ALLOWED_ORIGINS = ["http://localhost:3000", "views://ghurki-cricket"];

export const isAllowedOrigin = (origin: string | undefined): boolean => {
	if (!origin) return true;

	if (ALLOWED_ORIGINS.includes(origin)) return true;

	try {
		const { hostname } = new URL(origin);

		if (
			hostname === "localhost" ||
			hostname === "127.0.0.1" ||
			hostname === "stats.alihamas.pk" ||
			hostname === "alihamas.pk" ||
			hostname.endsWith(".alihamas.pk") ||
			(hostname.startsWith("ghurki-cricket") && hostname.endsWith(".vercel.app"))
		) {
			return true;
		}
	} catch {
		return false;
	}

	return false;
};
