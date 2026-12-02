# Setting up Mindbuilding

About 15 minutes, once. After this, the app runs on its own: free hosting on
GitHub Pages, your data in your own Supabase project.

## 1. Create your private tables (Supabase)

1. Open your project at supabase.com → **SQL Editor** → **New query**.
2. Paste everything from `setup.sql`, then press **Run**. You should see "Success. No rows returned".

## 2. Sign-in settings (Supabase)

1. **Authentication → Sign In / Providers → Email**: turn **off** "Confirm email", then **Save**.
   (If your dashboard shows "Allow unverified email sign in" instead, turn that **on**.)
   It's your private app, so there is no need to confirm your own address.
2. You'll come back here in step 6 to stop anyone else from signing up.

## 3. Connect the app to your project

In Supabase, press **Connect** (top of the project) or go to **Project Settings → API**, and copy:

- the **Project URL** (looks like `https://abcdefgh.supabase.co`)
- the **publishable key** (or "anon public" key)

Open `js/config.js` and paste them in place of the placeholders. Both are safe to
be public. **Never** put your database password anywhere in the app.

## 4. Put the app online (GitHub)

1. On github.com: **+** (top right) → **New repository**. Name it `mindbuilding`, keep it **Public**, press **Create repository**.
2. On the new page, click **uploading an existing file**.
3. On your PC, unzip `mindbuilding.zip`, open the folder, select **everything inside it** (all files and folders) and drag it onto the GitHub page. Wait for the upload, then press **Commit changes**.
4. **Settings → Pages**. Under "Branch" choose **main** and **/ (root)**, then **Save**.
5. After a minute or two the page shows your address: `https://YOUR-USERNAME.github.io/mindbuilding/`

## 5. Create your account

Open that address, tap **First time? Create your account**, and choose an email and password.

## 6. Lock sign-ups (Supabase)

**Authentication → Sign In / Providers**: turn **off** "Allow new users to sign up", then **Save**.
Your own account keeps working; nobody else can create one.

## 7. Add it to your home screen

- **iPhone / iPad:** open the address in **Safari** → **Share** → **Add to Home Screen** → **Add**. Open it from the icon and sign in once.
- **PC:** open it in Chrome or Edge and sign in. Optionally use the install icon in the address bar.

## Updating later

When a new stage is ready, upload the new files the same way (drag them in and
commit). Your data is in Supabase, so nothing is lost when files change.
