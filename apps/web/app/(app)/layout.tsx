import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import { AppHeader } from "@/components/layout/AppHeader";
import { LOGIN_PATH } from "@/lib/auth/redirects";
import { getCurrentUser } from "@/lib/auth/current-user";

export default async function AppLayout({ children }: { children: ReactNode }) {
  // proxy.ts already redirects anonymous users; this guards against a stale or bypassed proxy.
  const user = await getCurrentUser();
  if (!user) {
    redirect(LOGIN_PATH);
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "grey.50" }}>
      <AppHeader organizationName={user.organization?.name ?? null} email={user.email} />
      <Container component="main" maxWidth="lg" sx={{ py: 4 }}>
        {user.organization ? (
          children
        ) : (
          // Organization onboarding (/setup-organization) lands with Week 1 task 5.
          <Alert severity="info">
            Your account is not part of an organization yet. Ask your organization owner to add you.
          </Alert>
        )}
      </Container>
    </Box>
  );
}
