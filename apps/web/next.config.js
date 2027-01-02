/** @type {import('next').NextConfig} */
const nextConfig = {
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "drive.google.com",
			},
			{
				protocol: "https",
				hostname: "dynamic-media-cdn.tripadvisor.com",
			},
			{
				protocol: "https",
				hostname: "**.cloudfront.net",
			},
			{
				protocol: "https",
				hostname: "movenpickresortcamranh.com",
			},
			{
				protocol: "https",
				hostname: "img.freepik.com",
			},
			{
				protocol: "https",
				hostname: "sitecore-cd-imgr.shangri-la.com",
				pathname: "/MediaFiles/**",
			},
			{
				protocol: "https",
				hostname: "media.homesbydickerson.com",
				pathname: "/390/**",
			},
			{
				protocol: "https",
				hostname: "altajdubai.com",
				pathname: "/wp-content/uploads/**",
			},
		],
	},
};

export default nextConfig;
