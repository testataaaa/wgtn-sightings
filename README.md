# Wellington Whale & Dolphin Sightings: setup guide

This guide takes about 30-40 minutes and needs no coding. You will set up three free accounts: Supabase (stores sightings and photos), GitHub (holds the site files) and Netlify (runs the website).

## What the site does

- A map of Wellington Harbour and the south coast with recent sightings, colour-coded by species. Older sightings fade, and an arrow shows the direction of travel.
- Anyone can log a sighting without an account: drop a pin, pick the species, and optionally add count, calves, behaviour, direction, time, photo and notes.
- Each new sighting sends a push alert through the free ntfy app. People can subscribe to everything, or only orca, whales or dolphins.
- "I can see them too" lets other watchers confirm a sighting, so people know it is still active.
- Clear guidance for stranded or entangled animals (call 0800 DOC HOT), DOC's watching rules, and links to report to DOC.
- CSV download of all sightings, for sharing with DOC or researchers.
- Moderation: hide or delete wrong or spam entries.
- Spam protection: limit of 3 sightings per person per 10 minutes, a hidden spam trap field, and checks that pins are inside the Wellington region.

## Step 1: Supabase (database)

1. Go to https://supabase.com and sign up (GitHub login is easiest).
2. Click **New project**. Name it `wgtn-sightings`, set a database password (save it somewhere), and choose the **Sydney** region. Create the project and wait a couple of minutes.
3. In the left menu open **SQL Editor**, click **New query**, paste in everything from `supabase/setup.sql`, and click **Run**. You should see "Success".
4. Open **Project Settings** (gear icon, bottom left) and copy two values:
   - **Project URL** (looks like `https://abcdxyz.supabase.co`). It is not on the API Keys page. Find it under **Data API** in the settings menu, or click **Connect** at the top of the project dashboard. You can also build it yourself: go to **General**, copy the **Project ID**, and write `https://PROJECT-ID.supabase.co`.
   - The **secret** key, on the **API Keys** page under **Secret keys** (starts with `sb_secret_`). Click the copy icon next to it. You do not need the publishable key.

Keep the secret key private. It only goes into Netlify's settings, never into any file.

## Step 2: GitHub (site files)

1. Sign up at https://github.com.
2. Click **+** (top right), then **New repository**. Name it `wgtn-sightings`, leave it Public or choose Private, and click **Create repository**.
3. On the next page click **uploading an existing file**.
4. Unzip the download on your computer. Open the `wgtn-sightings` folder and drag **everything inside it** (the `site`, `netlify` and `supabase` folders plus `netlify.toml` and `README.md`) into the upload box. Folder structure must be kept, so use Chrome or Edge for this step.
5. Click **Commit changes**.

## Step 3: Netlify (website)

1. Sign up at https://netlify.com using your GitHub account.
2. Click **Add new site**, then **Import an existing project**, then **GitHub**, and choose the `wgtn-sightings` repository.
3. Leave all build settings as they are (they come from `netlify.toml`) and click **Deploy**.
4. When it finishes, go to **Site configuration**, then **Environment variables**, and add:

| Key | Value |
|---|---|
| `SUPABASE_URL` | Your Supabase Project URL |
| `SUPABASE_SECRET_KEY` | Your Supabase secret key |
| `NTFY_TOPIC` | Your alert topic name (see Step 4) |
| `ADMIN_TOKEN` | A long password you make up, at least 12 characters, for moderation |

5. Go to **Deploys**, click **Trigger deploy**, then **Deploy site**, so the new settings take effect.
6. Optional: under **Site configuration**, then **Change site name**, pick something like `wgtn-sightings` to get `wgtn-sightings.netlify.app`.

Note: Netlify's drag-and-drop deploy does not include the server functions this site needs, so use the GitHub route above.

## Step 4: Alerts (ntfy)

1. Choose a topic name that is unique and hard to guess, for example `wgtn-whales-k7q2` (add your own random letters). Anyone who knows the topic name could send messages to it, so avoid obvious names like `whales`.
2. Put that name in the `NTFY_TOPIC` setting in Netlify (Step 3).
3. Install the ntfy app on your phone (iPhone or Android), tap **+**, and subscribe to your topic. The site's **Get alerts** button shows everyone the topic names:
   - `your-topic` for all sightings
   - `your-topic-orca`, `your-topic-whales`, `your-topic-dolphins` for one group only

## Step 5: Test it

1. Open your site, tap **Log a sighting**, place the pin, choose a species and tap **Log sighting**.
2. Check that the sighting appears on the map and that your phone gets an alert.
3. Remove the test entry: open your site with `?admin` on the end (for example `https://wgtn-sightings.netlify.app/?admin`), tap **Delete** on the sighting and enter your `ADMIN_TOKEN`.

## Running the site

- **Moderation:** use the `?admin` address whenever you need to hide or delete a sighting. Hidden sightings can be unhidden.
- **Promotion:** ask the Facebook group admins to pin a post with the site link and the alert instructions.
- **Data for DOC:** the Guide has a "Download all sightings (CSV)" link.
- **Free plan limits:** Supabase's free plan gives 500 MB of database and 1 GB of photo storage. Photos are shrunk on the phone before upload, so this allows thousands of photos. Free Supabase projects pause after a week without activity; the site runs a small daily check to prevent that, and Supabase emails a warning before any pause.
- **Changing things later:** edit files directly on GitHub (open a file, click the pencil icon, commit). Netlify redeploys automatically within a minute or two.

## Optional settings

| Key | Purpose |
|---|---|
| `SITE_URL` | Custom domain for alert links, if you add one. Netlify's own address is used automatically otherwise. |
| `NTFY_SERVER` | Use a different ntfy server instead of ntfy.sh. |
| `NTFY_TOKEN` | Access token if you reserve your topic with an ntfy paid plan, which stops others posting to it. |
| `IP_SALT` | Any random text. Used to anonymise visitor addresses for spam limits. |

## Files

- `site/index.html`: the website (map, list, sighting form, alerts and guide).
- `netlify/functions/`: server code. `submit` saves sightings and sends alerts, `sightings` lists them and exports CSV, `confirm` handles "I can see them too", `admin` handles moderation, `keepalive` runs daily.
- `netlify/lib/`: shared code, including the species list.
- `supabase/setup.sql`: database setup.

To add or rename a species, update the list in both `site/index.html` (near the top of the script) and `netlify/lib/species.mjs`.
