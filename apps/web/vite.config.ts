import { seo } from "@ghurki-cricket/seo";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	server: {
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
	},
	resolve: {
		tsconfigPaths: true,
	},
	build: {
		rolldownOptions: {
			output: {
				codeSplitting: {
					groups: [
						{ name: "vendor-react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
						{ name: "vendor-tanstack", test: /node_modules[\\/]@tanstack[\\/]/, priority: 25 },
						{ name: "vendor-supabase", test: /node_modules[\\/]@supabase[\\/]/, priority: 20 },
						{ name: "vendor-ui", test: /node_modules[\\/](@base-ui|lucide-react)[\\/]/, priority: 15 },
						{ name: "vendor-remotion", test: /node_modules[\\/](remotion|@remotion)[\\/]/, priority: 15 },
					],
				},
			},
		},
	},
	plugins: [
		tailwindcss(),
		tanstackRouter({ target: "react", autoCodeSplitting: true }),
		react(),
		seo(),
		{
			name: "google-analytics",
			apply: "build",
			transformIndexHtml() {
				return [
					{
						tag: "script",
						injectTo: "head",
						attrs: { async: true, src: "https://www.googletagmanager.com/gtag/js?id=G-M5LYMCJYDX" },
					},
					{
						tag: "script",
						injectTo: "head",
						children:
							'window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag("js", new Date());\ngtag("config", "G-M5LYMCJYDX");',
					},
				];
			},
		},
	],
});
