# Connect the dashboard and website to Appwrite (free plan)

About 20 minutes. Until you finish, everything still works: the website shows its built-in portfolio and the dashboard runs in Local demo mode (data in your browser only).

> These steps were written without access to your Appwrite account, so they have not been tested against it. If a screen looks different, follow the closest option and tell me what you see.

## 1. Create the project
1. Sign up at appwrite.io (Cloud) and create a project named **Landiqoo**.
2. **Settings → Platforms → Add platform → Web.** Add the hostname `landiqoodevs.github.io` (it covers both your website and your dashboard, since only the hostname matters, not the path). Add `localhost` too if you want to test on your own computer.
3. Copy the **API endpoint** (looks like `https://fra.cloud.appwrite.io/v1`) and the **Project ID**.

## 2. Create your admin account
1. **Auth → Users → Create user** with `landiqoofounders@gmail.com` and a strong password. Copy this user's **User ID**.
2. In **Auth → Settings**, switch off anything that lets visitors sign themselves up (for example, limit total users to 1). Even if someone did register, step 3 gives them no access.

## 3. Database
1. **Databases → Create database** (name: `landiqoo`). Copy its ID.
2. Create three collections. In each, open **Settings → Permissions** and add the permissions below, using **Select users → your User ID**:

| Collection | Permissions | Attributes (all required unless noted) |
|---|---|---|
| `projects` | Create, Read, Update, Delete for **your user only** | `name` string 200, `status` string 30, `data` string 20000 |
| `portfolio` | **Any: Read**. Your user: Create, Update, Delete | `data` string 8000 |
| `handoffs` | Create, Read, Update, Delete for **your user only** | `data` string 20000 |

3. Leave "Document security" **off** for `projects` and `handoffs`. Turn it **on** for `portfolio` (the dashboard marks each published project as publicly readable).
4. Copy the three collection IDs.

## 4. The function (handoff pages and client emails)
1. **Functions → Create function** named `landiqoo-api`, runtime **Node.js** (latest offered). Entrypoint `src/main.js`, build command `npm install`.
2. Deploy the folder `appwrite/functions/landiqoo-api` (upload it, or connect a GitHub repo and set the root directory to that folder).
3. **Settings → Execute access:** add **Any**. (Handoff pages are public by design. Email sending is protected inside the code: only your user ID may send.)
4. **Settings → Variables**, add:
   - `ADMIN_USER_ID` = your User ID
   - `DATABASE_ID` = the database ID
   - `HANDOFFS_COLLECTION_ID` = the handoffs collection ID
   - `APPWRITE_API_KEY` = a new API key (**Overview → Integrations → API keys**) with only the **Databases read** scopes
   - `SMTP_USER` = `landiqoofounders@gmail.com`
   - `SMTP_PASS` = a Google **App Password** (Google Account → Security → 2-Step Verification must be on → App passwords). Never your normal password.
   - optional: `SMTP_HOST` / `SMTP_PORT` for another provider
5. Redeploy after adding variables. Copy the **Function ID**.

## 5. Fill in `js/config.js` (in BOTH repositories)
Your website repository (`Landiqoo`) and your dashboard repository (`Landiqoodashboard`) each have a `js/config.js`. Paste the **same** endpoint, project ID, database ID, collection IDs and function ID into both, then commit and push both. The website only uses the endpoint, project ID, database ID and portfolio collection; the dashboard uses all of them.

## 6. Check it
1. Open https://landiqoodevs.github.io/Landiqoodashboard/, sign in, go to **Settings → Test connection**.
2. Add a project, tick **Show on the Landiqoo website**, save. Reload the public site: it should appear in "Our Work".
3. Run a test delivery to your own email address and open the handoff link in a private window.

## Things to know
- **Free plan pausing:** Appwrite pauses free projects after about a week without activity. Using the dashboard keeps it awake.
- **Backups:** use Settings → Export backup regularly.
- **Handoff links** are unguessable but public: anyone holding the link can open that page. Revoke it any time from the delivery wizard. File downloads are links you paste in (for example cloud-storage share links), so their access is controlled where the files live.
- **Costs/limits** can change; check Appwrite's current free plan before relying on it for client work.
