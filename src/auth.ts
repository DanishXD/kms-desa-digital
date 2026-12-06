import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { isAllowedAuthProvider, SESSION_MAX_AGE_SECONDS, SESSION_UPDATE_AGE_SECONDS, shouldRefreshSessionUser } from "@/lib/auth-policy";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { findUserById, verifyCredentials } from "@/server/store";

const LOGIN_LIMIT = 20;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS, updateAge: SESSION_UPDATE_AGE_SECONDS },
  providers: [
    Credentials({
      name: "Email",
      credentials: { email: { label: "Email", type: "email" }, password: { label: "Kata sandi", type: "password" } },
      async authorize(creds, request) {
        const email = String(creds?.email ?? "").trim().toLowerCase();
        const password = String(creds?.password ?? "");
        if (!email || !password) return null;
        const ip = request instanceof Request ? clientIp(request) : "unknown";
        const limit = rateLimit(`login:${ip}:${email}`, LOGIN_LIMIT, LOGIN_WINDOW_MS);
        if (!limit.ok) return null;
        const user = await verifyCredentials(email, password);
        if (!user) return null;
        return { id: user.id, email: user.email, name: user.name, role: user.role, innovatorId: user.innovatorId, villageId: user.villageId } as unknown as import("next-auth").User;
      },
    }),
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [Google({ clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET })]
      : []),
  ],
  callbacks: {
    async signIn({ account }) {
      // Tolak provider tanpa pemetaan User lokal (mis. Google).
      return isAllowedAuthProvider(account?.provider);
    },
    async jwt({ token, user }) {
      if (user) {
        const u = user as unknown as { role?: string; innovatorId?: string; villageId?: string };
        token.role = u.role; token.innovatorId = u.innovatorId; token.villageId = u.villageId;
        token.checkedAt = Date.now();
        return token;
      }
      // Role bisa berubah (mis. dipromosikan/dicabut). Segarkan minimal tiap 5 menit
      // dan cabut isi token bila akun sudah tidak ada.
      if (token.sub && shouldRefreshSessionUser(token.checkedAt)) {
        const fresh = await findUserById(token.sub);
        if (fresh) {
          token.role = fresh.role;
          token.innovatorId = fresh.innovatorId;
          token.villageId = fresh.villageId;
          token.name = fresh.name;
          token.email = fresh.email;
        } else {
          token.role = undefined;
          token.innovatorId = undefined;
          token.villageId = undefined;
        }
        token.checkedAt = Date.now();
      }
      return token;
    },
    async session({ session, token }) {
      const s = session as unknown as { user: Record<string, unknown> };
      s.user.id = token.sub; s.user.role = token.role; s.user.innovatorId = token.innovatorId; s.user.villageId = token.villageId;
      return session;
    },
  },
  pages: { signIn: "/login" },
});
