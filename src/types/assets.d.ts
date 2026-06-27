// Ambient declarations for style side-effect imports so `tsc`/`next build`
// don't flag `import "./globals.css"` (Next handles these at bundle time).
declare module "*.css";
declare module "*.scss";
