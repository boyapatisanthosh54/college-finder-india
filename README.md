# College Finder India

College Finder India: demo mobile + OTP login, college recommendations, profile, contact form, and a college assistant with browser speech input. The public demo assistant answers from the bundled sample college list and general admissions-planning guidance. For open-ended AI replies when running locally, the app can use Ollama. Contact messages and student profiles are stored in a local SQLite database when demo mode is off.

## Run in VS Code
1. Install Node.js 22.5 or newer.
2. Install Python 3 and Ollama.
3. Pull the default local model once: `ollama pull qwen2.5:3b`.
4. Open this folder in a terminal and run `npm start`.
5. Open `http://localhost:3000` in your browser. Keep Ollama running for AI replies; browser voice input requires microphone permission and a supported browser.

## Files
- `index.html` - page structure
- `style.css` - responsive styling, light/dark mode
- `script.js` - login, profile, recommendations, contact form, chatbot, sample college records
- `server.js` - local web server and JSON API
- `assistant.py` - dependency-free Python client for the local Ollama chat model
- `data/college-finder.sqlite` - created automatically for app settings, submitted messages, and student profiles

## Next steps
- Replace the demo OTP with Firebase Phone Authentication.
- Replace the `COLLEGES` array in `script.js` with data from a database/API.
- Import an authorized official college export to replace the sample college records.
- Set `OLLAMA_MODEL` to another model installed in Ollama if you prefer a different response quality or speed trade-off.

The optional app contact number is configured with the `CONTACT_PHONE` environment variable and is not included in the repository. Contact submissions store the sender's name, phone number, message, and submission time. Student profiles are saved by mobile number and include education, completion year, course, annual-fee range, preferred state, institution ownership, hostel need, and scholarship interest. The AI API is `POST /api/chat`; set `OLLAMA_MODEL` to use a different local model. Check backend availability at `http://localhost:3000/api/health`. The local database should not be exposed publicly without real authentication, rate limiting, and deployment configuration; OTP login is still a demo and does not authenticate API requests.

## Public demo deployment
Live demo: https://college-finder-india.onrender.com

The included `render.yaml` deploys the Node service on Render with `DEMO_MODE=true`. In this mode, profile reads/writes and contact-message storage are deliberately disabled because the demo OTP is not real authentication. Preferences are kept in browser memory for the current session only. The chatbot works in demo mode using the bundled sample data and general admissions guidance; open-ended Ollama-backed AI is available only when running locally with Ollama configured. College browsing and sample recommendations remain available. Render's free service uses an ephemeral filesystem; do not enable personal-data persistence there. Configure `CONTACT_PHONE` in the Render dashboard only if you intend that number to be public.

To deploy, push this folder to a GitHub repository, then create a new Render Blueprint from that repository and apply `render.yaml`. The service binds to Render's provided `PORT` and listens on all network interfaces. Verify `/api/health` reports `status: "ok"`, `demoMode: true`, and `ai: "sample-data assistant"` after deploy.

The college names inside the app are sample records, not an all-India database. The Colleges page links to the official [AISHE Higher Education Institution Directory](https://dashboard.aishe.gov.in/hedirectory/#/hedirectory), which reports 54,319 colleges. Its institutional directory does not provide current course-level eligibility and entrance requirements; students must confirm those details with each college. The AIKosh AISHE dataset is listed under the Open Government License, India, but its download requires an AIKosh login. AISHE's directory blocks iframe embedding and its list API rejected public search requests during integration, so no complete nationwide export has been imported.
