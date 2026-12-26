import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/products/:path*",
    "/categories/:path*",
    "/inventory/:path*",
    "/sales/:path*",
    "/purchases/:path*",
    "/analytics/:path*",
    "/reports/:path*",
    "/settings/:path*",
  ],
};
