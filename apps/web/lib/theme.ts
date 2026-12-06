"use client";

import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  cssVariables: true,
  palette: {
    primary: { main: "#1f4e79" },
  },
  typography: {
    fontFamily: "var(--font-inter), system-ui, sans-serif",
  },
});
