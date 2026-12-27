# Waris Amir, portfolio

My personal site: https://backend-portfoolio.vercel.app/

It covers my work experience, projects, open source, skills and education. The site is one static page: `index.htm` for the content and `site.css` for the styles. The 3D robot is a three.js scene in `src/robot.mjs`, bundled into `robot.js`. The page still works without WebGL, and holds still when reduced motion is on.

The "Ask my robot" section answers questions using only the facts in `ask/profile.mjs`. `api/ask.mjs` sends them to gpt-oss-120b, an open-weight model hosted by Groq, when `GROQ_API_KEY` is set in Vercel. Otherwise the page uses prewritten answers.

## Run locally

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Then open http://127.0.0.1:8000/

After changing `src/robot.mjs`, rebuild the bundle (in a folder where `three@0.188` and `esbuild` are installed):

```bash
npx esbuild src/robot.mjs --bundle --minify --format=esm --legal-comments=inline --outfile=robot.js
```

## Contact

- Email: warisamir1918@gmail.com
- GitHub: https://github.com/warisamir
- LinkedIn: https://www.linkedin.com/in/waris-amir-0387461b3/
