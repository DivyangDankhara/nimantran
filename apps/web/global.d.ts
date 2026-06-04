// Side-effect CSS imports (Next handles these at build; declared here for tsc).
declare module "*.css";

// @fontsource packages resolve to CSS; side-effect imports only (see src/lib/indic-fonts.ts).
declare module "@fontsource/*";
