# JobShield PH — Setup Guide (step by step)

This guide shows how to run JobShield PH on your own computer. No coding experience is needed. It takes about 10 minutes the first time.

---

## 1. Install what you need (one time only)

### Node.js (required)
1. Go to **https://nodejs.org**
2. Download the **LTS** version (the button on the left) and install it. Keep clicking **Next** with the default options.
3. Check that it worked. Open **Command Prompt** (press the Windows key, type `cmd`, press Enter) and type:
   ```
   node -v
   npm -v
   ```
   Both should print a version number (for example `v22.x.x` and `10.x.x`).
   If you see *"'node' is not recognized"*, close Command Prompt, open it again, and retry. If it still fails, restart your computer.

### Git (optional, only needed to download with `git clone`)
- Download from **https://git-scm.com/download/win** and install with the default options.

### A code editor (optional, recommended)
- **Visual Studio Code**: https://code.visualstudio.com

---

## 2. Get the project

**Option A — Download ZIP (easiest)**
1. On the GitHub page of this repository, click the green **Code** button → **Download ZIP**.
2. Right-click the ZIP file → **Extract All…** → choose a folder, e.g. `C:\Users\<you>\Documents\jobshield-ph`.

**Option B — Git clone**
```
cd %USERPROFILE%\Documents
git clone https://github.com/<your-username>/jobshield-ph.git
```

> Tip: avoid keeping the project inside a **OneDrive** folder. OneDrive syncs the thousands of files in `node_modules`, which makes installs slow and can lock files.

---

## 3. Open a terminal in the project folder

- **In File Explorer:** open the `jobshield-ph` folder (the one that contains `package.json`), click the address bar, type `cmd`, and press Enter.
- **In VS Code:** File → Open Folder → choose `jobshield-ph`, then Terminal → New Terminal.

---

## 4. Install the project's packages (first time, and after every update)

```
npm install
```

This downloads everything the app needs into a `node_modules` folder (1–3 minutes).

- Messages like *"15 vulnerabilities"* are normal for development tools. **Do not** run `npm audit fix --force`; it can break the project.

---

## 5. Start the app

```
npm run dev
```

You will see something like:

```
  VITE v5.x  ready in 500 ms
  ➜  Local:   http://localhost:5173/
```

Open **http://localhost:5173** in Chrome or Edge. The app is running.

- To **stop** the app: click the terminal and press **Ctrl + C** (type `Y` if asked).
- To **start it again** later: open a terminal in the folder and run `npm run dev` (no need to `npm install` again unless the code changed).

---

## 6. Try it

1. Click **Check a job post**.
2. Use one of the three ways:
   - **Paste the words** — copy a job post's text and paste it.
   - **Use a screenshot** — press **Win + Shift + S**, drag a box around a job post, then press **Ctrl + V** on the page. You can also drag a picture in or choose a file.
   - **Fill in a form** — type the job title, company, email, salary and description.
3. Click **Check this job post** to see the result.

**Test files included**
- Under *"No job post? Try an example"*, four fictional examples load with one click.
- `test-samples/high-risk-sample.png` is a fictional job-post screenshot. Open it, screenshot it (Win + Shift + S), and press Ctrl + V on the app. It should come out **High risk**.

**Text size:** use the **A / A+ / A++** buttons in the top bar.

> The **first** screenshot in each session needs internet: the picture reader downloads its English data (a few MB). Pasted text and the form work offline.

---

## 7. Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs the automated tests (15 tests) |
| `npm run build` | Makes a production version in the `dist` folder |
| `npm run preview` | Opens the production version at http://localhost:4173 |
| `npm run build:single` | Makes **one file**, `dist-single/index.html`, that you can double-click to open without running a server — handy for presentations |

---

## 8. Troubleshooting

| Problem | Fix |
| --- | --- |
| `'npm' is not recognized` | Install Node.js (step 1), then close and reopen the terminal. |
| PowerShell says *"running scripts is disabled on this system"* | Use **Command Prompt** (`cmd`) instead, or run once in PowerShell: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| `npm install` is very slow or shows `EPERM` / `EBUSY` | Move the folder out of OneDrive, or pause OneDrive syncing, then run `npm install` again. |
| *"Port 5173 is in use"* | Another copy is running. Close the other terminal, or use the new address Vite prints (e.g. 5174). |
| The page is blank | Make sure you opened the address from the terminal (http://localhost:5173), not the `index.html` file. For a double-click file, use `npm run build:single`. |
| *"The picture reader could not load"* | You are offline or a network blocks `cdn.jsdelivr.net`. Connect to the internet, or paste the words instead. |
| The screenshot reads some words wrong | Fix them in the review box before clicking **Check this job post**. Clear screenshots work better than photos. |
| Something else broke after editing code | Delete the `node_modules` folder and run `npm install` again. |

---

## 9. Project facts (for the paper / defense)

- **Stack:** React 18 + TypeScript, Vite, Tailwind CSS, jsPDF (PDF report), Tesseract.js (reads screenshots).
- **No backend, no database, no external AI API.** Everything runs in the browser.
- **Privacy:** the posting, the screenshot and the result stay in memory only. Nothing is saved to the browser, a server or logs. Reloading the page clears everything.
- **Scoring:** see `README.md` and the app's **How it works** page.
