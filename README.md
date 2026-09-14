# ISO Recon Mapping Panel - UI Final

## Critical preservation rule
The files in `public/visa-parser/` are exact copies of the supplied working parser files:
- `app.js`
- `mapping.js`
- `ctf-template.js`
- `index.html`
- `styles.css`

They are not imported into React and are not rewritten. The React SPA displays the original parser inside an isolated iframe so its DOM, script loading order, event listeners and business logic remain unchanged.

## Run
```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal.
