# Contributing to Zombie Survival Challenge

Thank you for checking out **Zombie Survival Challenge**! Contributions that improve gameplay feel, WebGL performance, mobile controls, or bug fixes are welcome.

## Development Workflow

1. **Fork & Clone**
   ```bash
   git clone https://github.com/8585vishal/zombie-survival-challenge.git
   cd zombie-survival-challenge
   npm install
   ```

2. **Create a Feature Branch**
   ```bash
   git checkout -b feat/your-improvement
   ```

3. **Run Local Dev & Build Checks**
   ```bash
   npm run dev
   npm run build
   ```
   Ensure `tsc -b && vite build` succeeds with zero TypeScript errors before opening a Pull Request.

## Guidelines

- Keep TypeScript strict mode clean (`tsconfig.json` has `"strict": true`).
- Never commit `node_modules/`, `dist/`, `.env` secrets, or API keys.
- Preserve mobile touch compatibility (`touch-action: none`, safe-area padding) alongside desktop controls.
- Keep procedural assets lightweight so desktop 1080p and mid-range mobile performance remain smooth.
