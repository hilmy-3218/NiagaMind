import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      businessName: string;
      role: "OWNER" | "MANAGER" | "STAFF";
    };
  }

  interface User {
    id: string;
    name: string;
    email: string;
    businessName: string;
    role: "OWNER" | "MANAGER" | "STAFF";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    businessName: string;
    role: "OWNER" | "MANAGER" | "STAFF";
  }
}
