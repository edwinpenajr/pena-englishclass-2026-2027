# Grade 8 English Final Review

A browser-based study app for the December 15, 2026 final. Students can work through all eight stations, check 48 practice questions, and write short challenge responses. The app stores progress in the current browser and requires no student account.

## Preview

Open `public/index.html` in a browser, or run `python3 -m http.server --directory public 8080` and visit http://localhost:8080.

## Cloudflare

Deploy the `public` directory as static assets with `npx --yes cf deploy ./public`. Use the same command as the Workers Builds deploy command when connecting the GitHub repository. The build command can be blank.
