import type { BuildEnvironmentOptions, ServerOptions } from "vite";

export const sharedServerConfig: ServerOptions = {
	port: 3000,
	host: true,
	proxy: {
		"^/players/.*\\.webp(\\?.*)?$": {
			target: "http://localhost:8000",
			changeOrigin: true,
		},
		"^/api(/.*)?$": {
			target: "http://localhost:8000",
			changeOrigin: true,
		},
	},
};

export const sharedBuildConfig: BuildEnvironmentOptions = {
	rolldownOptions: {
		output: {
			codeSplitting: {
				groups: [
					{ name: "vendor-react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
					{ name: "vendor-tanstack", test: /node_modules[\\/]@tanstack[\\/]/, priority: 25 },
					{ name: "vendor-supabase", test: /node_modules[\\/]@supabase[\\/]/, priority: 20 },
					{ name: "vendor-ui", test: /node_modules[\\/]@base-ui[\\/]/, priority: 15 },
					{ name: "vendor-remotion", test: /node_modules[\\/](remotion|@remotion)[\\/]/, priority: 15 },
				],
			},
		},
	},
};
