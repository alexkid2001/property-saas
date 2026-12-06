import NextLink from "next/link";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { logout } from "@/lib/actions/auth";

export function AppHeader({ organizationName, email }: { organizationName: string | null; email: string }) {
  return (
    <AppBar position="static" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: "divider" }}>
      <Toolbar sx={{ gap: 2 }}>
        <Typography variant="subtitle1" component="span" sx={{ fontWeight: 600 }} noWrap>
          {organizationName ?? "Property SaaS"}
        </Typography>
        {/* Only modules that exist get a nav entry. */}
        <Button component={NextLink} href="/properties" color="inherit">
          Properties
        </Button>
        <Box sx={{ flexGrow: 1 }} />
        <Typography variant="body2" color="text.secondary" noWrap sx={{ display: { xs: "none", sm: "block" } }}>
          {email}
        </Typography>
        <Box component="form" action={logout}>
          <Button type="submit" color="inherit">
            Log out
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
