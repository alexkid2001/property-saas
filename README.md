# Property SaaS

React + TypeScript workspace for property management.

## UI

Material UI (MUI) is the default component library for `apps/web`. Use MUI
components and `sx`/theme styling for new UI; use `@mui/icons-material` for icons.
Import components from their individual package paths. Shared business types and
labels stay in `packages/shared`; presentation styles belong in the web app.

MUI uses Emotion. React, React DOM and the root `react-is` override are aligned
on React 18.3.1, as required by MUI for React 18 compatibility.

## Validation

```sh
npm ci
npm run typecheck
```

The current web workspace contains the Kanban `TaskCard` component. The Next.js
application shell and production build script are planned but not implemented yet.
When adding the shell, configure MUI's App Router integration and place the shared
ThemeProvider/CssBaseline at the application root.
