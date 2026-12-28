# TechLend Equipment Loan System

ITEC 245 Final Integrated Project — Student ID: `00075845`

## How to run
1. Open the project folder in VS Code (with Live Server) or WebStorm.
2. Serve `index.html` over a local server (`http://localhost...`).
    - Running over a local server is needed so the light/dark theme cookie (`techlend_theme`) saves properly in the browser.
3. All records save locally in `localStorage` with no backend server required.

## Parameters used
- P1 (Student max loan days): `7`
- P2 (Late fee per day): `30.00 TTD`
- P3 (Service interval): `4 completed loans`
- P4 (Camera usage fee per day for students): `25.00 TTD`

## Known issues & limitations
- Opening `index.html` directly via `file://` works for `localStorage` and `sessionStorage`, but browsers block `document.cookie` for the theme toggle on `file://`.
- No server or login system is used; data is stored per browser.

## Repository
- GitHub: https://github.com/mrslcgb/ITEC245_TechLend

## Acknowledgements
- Course materials and assignment brief for ITEC 245 (Intro. to Scripting Languages, COSTAATT).
- MDN Web Docs for reference on `localStorage`, `sessionStorage`, `document.cookie`, Clipboard API, and `setInterval`.