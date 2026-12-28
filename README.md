# The Family Awards

A live "who in the family is most likely to..." voting game. The host picks a question, it appears on
everyone's phone at once, they vote, and the winner is revealed on a podium.

| Page | Who it's for |
| --- | --- |
| `/` | Everyone. Open the link and vote. |
| `/admin` | The host. Questions, family, and running the game. |
| `/tv` | Optional big screen with a QR code to join. |

It runs on Cloudflare Workers with one Durable Object holding the live connections and the saved data.
Durable Objects with SQLite storage are available on Cloudflare's free plan.

## Put it online

**From GitHub (works from a phone):** in the Cloudflare dashboard open Workers & Pages, create an
application, import this repository, keep the default settings (deploy command `npx wrangler deploy`) and deploy.

**From a computer:** install Node.js 22.19 or newer, open a terminal in this folder, then run:

    npm install
    npx wrangler login
    npm run deploy

Then open `/admin` on your new address **straight away**: the first person there chooses the host PIN.

Forgot the PIN? Add a secret named `ADMIN_PIN` to the Worker in Cloudflare. It replaces the old one.

## Good to know

- Each phone gets one vote per question and can change it until voting closes. A private browser window counts as another phone.
- Individual votes are never sent to anyone's screen, including the host's.
- Questions can be pasted straight from WhatsApp: the date and sender name are removed.
- The player and TV screens run `public/app.js`, a build of `client/` that also works on old TV browsers (from about 2016). After changing `client/`, or `common.js`, `creatures.js`, `music.js` or `share.js` in `public/`, run `npm run build` and commit the result. TVs from before about 2021 get the simpler `public/old-tv.css`.
- After the final awards, the player screen and the host desk have a button that draws the results as a picture (`public/share.js`) and opens the phone's share menu.
- The screens are in Arabic. People without a photo get a cartoon creature (`public/creatures.js`).
- Anyone with the link can join. Search engines are told not to list it.
- "Clear all results" in Setup starts a new game and keeps your questions and family.

## Run it locally

    npm install
    npm run dev

## Music credits

By Kevin MacLeod ([incompetech.com](https://incompetech.com)), licensed under
[Creative Commons: By Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Volume and endings adjusted.
Keep the credit line on the waiting screen: the licence requires it.

- "Happy Happy Game Show" (`public/audio/show.mp3`)
- "Local Forecast - Elevator" (`public/audio/think.mp3`)
- "Winner Winner!" (`public/audio/win.mp3`)

The winner clip (`public/audio/zaffe.mp3`) is "[Egyptian Mizmar at Wedding](https://archive.org/details/EgyptianMizmarAtWedding)"
by krezk, from 0:35 to the end, licensed under [CC BY-NC-SA 2.5 CA](https://creativecommons.org/licenses/by-nc-sa/2.5/ca/):
non-commercial use only, with credit, and the trimmed clip carries the same licence.
