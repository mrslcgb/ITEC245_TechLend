# TechLend Equipment Loan System

ITEC 245 Final Integrated Project — Student ID: `00075845`, Student Name: `Leiah Charles`

## My parameters (last digit 5)
- P1 (student max loan days): 7
- P2 (late fee per day): 30.00 TTD
- P3 (service interval): 4 completed loans
- P4 (camera fee per day): 25.00 TTD

## How to run
1. You can open index.html in Chrome, Edge or Firefox, but the theme cookie only works through a local server (Live Server in WebStorm or VS Code).Right-click index.html, choose Open in → Browser, and pick Chrome. WebStorm serves the page itself, so the address bar should start with http://localhost.  
2. Data is saved in the browser, so "Reset sample data" on the Reports tab returns to the starting state. Live Server in VS Code also works.

## Known issues & limitations
- The theme cookie isn't saved when the page is opened directly from the file.
- The clipboard copy needs permission from the browser (The app shows a message if the copy fails).
- Equipment can't be edited or un-retired once added.
- If saved data is damaged, sample data is shown in memory with a warning (it isn't saved over the damaged text).

## Repository
- GitHub: https://github.com/mrslcgb/ITEC245_TechLend

## Acknowledgements
- Course materials and assignment brief for ITEC 245 (Intro. to Scripting Languages, COSTAATT).
- MDN Web Docs for reference on `localStorage`, `sessionStorage`, `document.cookie`, the Clipboard API, and `setInterval`.
- YouTube tutorials:
  - [Learn JavaScript CLASSES in 6 minutes! — Bro Code](http://www.youtube.com/watch?v=U2vxAEiaVRY)
  - [Javascript Classes Explained | Javascript Factory Functions | es6 private variables properties — Dave Gray](http://www.youtube.com/watch?v=5fmifZZeJJ4)
  - [Learn Event Delegation In 10 Minutes — Web Dev Simplified](http://www.youtube.com/watch?v=cOoP8-NPLSo)
  - [Storing Objects with Local Storage in JavaScript — dcode](http://www.youtube.com/watch?v=AUOzvFzdIk4)
  - [Learn Regular Expressions In 20 Minutes — Web Dev Simplified](http://www.youtube.com/watch?v=rhzKDrUiJVk)