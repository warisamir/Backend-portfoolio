# Waris Amir, portfolio

My personal site: https://backend-portfoolio.vercel.app/

It covers my work experience, projects, open source, skills and education. The site is one static page: `index.htm` for the content and `site.css` for the styles. The 3D robot is a three.js scene in `src/robot.mjs`, bundled into `robot.js`. The page still works without WebGL, and holds still when reduced motion is on.

The "Ask my robot" section answers typed and spoken questions using only the facts in `ask/profile.mjs`. It runs on Cloudflare Workers AI, with open models for listening and answering:

| Step | Endpoint | Model |
|---|---|---|
| Speech to text | `api/listen.mjs` | Whisper large-v3-turbo |
| Answer | `api/ask.mjs` | Gemma 4 26B |
| Text to speech, English | `api/speak.mjs` | Deepgram Aura-1 |

Hindi answers are read by the visitor's own device. Without the Cloudflare settings, or once the free daily limit is used up, the page uses prewritten answers.

## Run locally

Copy `.env.example` to `.env` and fill it in, or leave it out to see the prewritten answers. Then, with Node 22:

```bash
node dev.mjs
node --test
```

The site opens at http://127.0.0.1:8000/. Set both values in the Vercel project settings to turn the models on there.

After changing `src/robot.mjs`, rebuild the bundle (in a folder where `three@0.188` and `esbuild` are installed):

```bash
npx esbuild src/robot.mjs --bundle --minify --format=esm --legal-comments=inline --outfile=robot.js
```

## Contact

- Email: warisamir085@gmail.com
- GitHub: https://github.com/warisamir
- LinkedIn: https://www.linkedin.com/in/waris-amir-0387461b3/
