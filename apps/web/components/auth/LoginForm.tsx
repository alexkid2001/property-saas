"use client";

import { useActionState } from "react";
import NextLink from "next/link";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { login, type AuthFormState } from "@/lib/actions/auth";

export function LoginForm({ next, initialMessage }: { next?: string; initialMessage?: string }) {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(login, {
    message: initialMessage,
  });

  return (
    <Stack component="form" action={formAction} spacing={2} noValidate>
      <Typography variant="h5" component="h1">
        Log in
      </Typography>
      {state.message && <Alert severity="error">{state.message}</Alert>}
      {next && <input type="hidden" name="next" value={next} />}
      <TextField
        name="email"
        defaultValue={state.values?.email}
        type="email"
        label="Email"
        autoComplete="email"
        required
        fullWidth
        error={Boolean(state.fieldErrors?.email)}
        helperText={state.fieldErrors?.email?.[0]}
      />
      <TextField
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        required
        fullWidth
        error={Boolean(state.fieldErrors?.password)}
        helperText={state.fieldErrors?.password?.[0]}
      />
      <Button type="submit" variant="contained" size="large" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </Button>
      <Typography variant="body2" color="text.secondary">
        No account?{" "}
        <Link component={NextLink} href="/signup">
          Sign up
        </Link>
      </Typography>
    </Stack>
  );
}
