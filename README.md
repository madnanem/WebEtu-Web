<div align="center">

<img src="webetu-local/public/webetu.jpeg" alt="WebEtu logo" width="120">

# WebEtu

**A clean, fast and bilingual way to check your university results on PROGRES.**

Grades · Timetable · Groups · Enrollments · Profile

English 🇬🇧 &nbsp;|&nbsp; العربية 🇩🇿 &nbsp;|&nbsp; Light & Dark mode

</div>

---

## What is WebEtu?

PROGRES is the official platform where Algerian students find their academic information. **WebEtu** gives you the same information in a modern, simple interface that works well on your phone and your computer.

Sign in with your usual PROGRES username and password, and see everything in one place.

## What can you do with it?

| | |
|---|---|
| 🏠 **Dashboard** | Your photo, your current enrollment and quick shortcuts |
| 👤 **Profile** | Your personal and academic information |
| 📝 **Enrollments** | Every academic year you have been registered |
| 📊 **Results** | Semester and annual results (bilans) |
| 👥 **Groups** | Your section and group for each year |
| 📅 **Timetable** | Your weekly schedule |
| ✅ **Exam grades** | Your exam results |
| ✏️ **Continuous assessment** | Your CC / TD / TP grades |
| 🌙 **Academic leave** | Your leave records, if any |

Plus: **English and Arabic** (with full right-to-left support), **light and dark themes**, and a layout made for **mobile**.

## Is it safe? Is it official?

- **Not official.** WebEtu is an independent student project. It is not affiliated with the Ministry of Higher Education and Scientific Research or PROGRES.
- **Your password is never stored.** It is only passed along to PROGRES to sign you in, exactly like on the official site.
- **No tracking, no ads, no database.** WebEtu keeps nothing about you on a server.
- **Only use a link from someone you trust.** If you are not the person running the server, your login passes through their computer. When in doubt, run your own copy (see below).

## How to use it

### Option 1: Use a shared link

If a friend runs WebEtu and sends you a link that looks like `https://cleaning-java-binary-milton.trycloudflare.com/#/dashboard`, just open it and sign in with your PROGRES account.

> These links change whenever the host restarts, and they only work while the host's computer is on. If a link stops working, ask for a new one.

### Option 2: Run it on your own computer (recommended)

You need **[Node.js](https://nodejs.org)** (version 18 or newer) and an internet connection **from Algeria**.

1. **Download** this project: click the green **Code** button on GitHub, then **Download ZIP**, and unzip it.
2. **Open a terminal** inside the `webetu-local` folder.
3. **Install and start:**
   ```bash
   npm install
   node server.js
   ```
4. **Open** your browser at **http://localhost:5000** and sign in.

That's it. Press `Ctrl + C` in the terminal to stop it.

### Option 3: Share it with friends

While WebEtu is running on your computer, open a second terminal and run:

```bash
cloudflared tunnel --url http://localhost:5000 --protocol http2
```

It prints a public link (`https://....trycloudflare.com`). Send it to your friends. You need [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) installed, and your computer must stay on while they use it.

## Why can't it be hosted on a normal free website host?

PROGRES only accepts connections coming from **inside Algeria**. Free hosts (Render, Vercel, Netlify...) run their servers abroad, so PROGRES refuses them. That's why WebEtu has to run on a computer connected in Algeria.

## Frequently asked questions

**"Sign-in failed" but my password is correct.**
Check that you can sign in on the official PROGRES site. If it works there, the server running WebEtu may not be able to reach PROGRES (it must be connected in Algeria).

**"Cannot reach the local server."**
The server is not running, or you opened the wrong address. Start it with `node server.js` and open `http://localhost:5000`.

**"Port 5000 already in use."**
Another program (or an old WebEtu window) is using it. Close it, or start WebEtu on another port:
```powershell
$env:PORT=5001; node server.js
```
Then open `http://localhost:5001`.

**The shared link doesn't open.**
The host's computer may be off, or the tunnel restarted and the link changed. Ask for a new link.

**Some sections are empty.**
PROGRES only shows data it has for you. For example, academic leave stays empty if you never had one.

## For developers

- Stack: **Node.js + Express** (server and relay), plain **HTML / CSS / JavaScript** (frontend, no build step).
- `server.js` serves the `public/` folder and relays `/api/...` requests to the PROGRES API.
- Translations live in `public/i18n.js`, the app logic in `public/app.js`.

Contributions and bug reports are welcome: open an **Issue** or a **Pull Request**.

## Disclaimer

WebEtu is provided as-is, for personal and educational use. Respect PROGRES's terms of use, and never share your password with anyone.

<div align="center">

Made with ❤️ by a ADNANE, for students.

</div>
