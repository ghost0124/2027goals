# 2027Goals

An Angular application for managing users and their goals. The app source is in [`2027-goals/`](2027-goals/).

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy-pages.yml` builds the Angular app and deploys it to GitHub Pages whenever changes are pushed to `main`. It also supports manual runs from the Actions tab.

1. Push this repository to GitHub with `main` as its default branch.
2. In the repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
3. Push to `main`, or run **Deploy Angular app to GitHub Pages** from the Actions tab.

Project Pages will be served at `https://OWNER.github.io/REPOSITORY/`. A user-site repository named `OWNER.github.io` will be served at `https://OWNER.github.io/`.

## Run locally

```bash
cd 2027-goals
npm ci
npm start
```

Open `http://localhost:4200/`.