/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      {source:'/print/roles', destination:'/archive', permanent:false},
      {source:'/roles', destination:'/operations', permanent:false},
      {source:'/roles/:id/document', destination:'/records/:id/document', permanent:false},
      {source:'/roles/:id', destination:'/records/:id', permanent:false},
      {source:'/task', destination:'/home', permanent:false},
      {source:'/mywork', destination:'/home', permanent:false},
      {source:'/collab', destination:'/operations', permanent:false},
      {source:'/schedule', destination:'/operations', permanent:false}
    ];
  },
  images: {
    // Supabase Storage 공개 URL
    remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co' }],
  },
};

export default nextConfig;
