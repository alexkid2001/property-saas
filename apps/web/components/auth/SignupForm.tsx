"use client";

import { useActionState } from "react";
import NextLink from "next/link";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { signup, type AuthFormState } from "@/lib/actions/auth";

export function SignupForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(signup, {});

  if (state.confirmationSent) {
    return (
      <Stack spacing={2}>
        <Typography variant="h5" component="h1">
          Check your email
        </Typography>
        <Typography color="text.secondary">
          We sent a confirmation link. Open it to activate your account, then log in.
        </Typography>
        <Link component={NextLink} href="/login">
          Back to log in
        </Link>
      </Stack>
    );
  }

  return (
    <Stack component="form" action={formAction} spacing={2} noValidate>
      <Typography variant="h5" component="h1">
        Create account
      </Typography>
      {state.message && <Alert severity="error">{state.message}</Alert>}
      <TextField
        name="fullName"
        defaultValue={state.values?.fullName}
        label="Full name"
        autoComplete="name"
        required
        fullWidth
        error={Boolean(state.fieldErrors?.fullName)}
        helperText={state.fieldErrors?.fullName?.[0]}
      />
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
        autoComplete="new-password"
        required
        fullWidth
        error={Boolean(state.fieldErrors?.password)}
        helperText={state.fieldErrors?.password?.[0] ?? "At least 8 characters."}
      />
      <Button type="submit" variant="contained" size="large" disabled={pending}>
        {pending ? "Creating account…" : "Sign up"}
      </Button>
      <Typography variant="body2" color="text.secondary">
        Already have an account?{" "}
        <Link component={NextLink} href="/login">
          Log in
        </Link>
      </Typography>
    </Stack>
  );
}
