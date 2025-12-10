# Rhema's Routing Demo

A beginner-friendly Node.js demo showing:
- **301 Redirect**: `/old` → `/new`
- **Internal Rewrite**: `/about` serves `public/about.html` without changing the URL
- **Static File Serving**: All files from the `public` folder

## Run Locally

```bash
node server.js
```

Visit `http://localhost:3000` and click the buttons to explore.

## Deploy

This project is deployed on Fly.io. See `fly.toml` for configuration.
