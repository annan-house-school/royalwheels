# Royal Wheels — by Josiah

Sports car buying and rental guide. Standard Next.js app, ready to import into Vercel. Includes 18 cars, brand pages, US dollar prices, rental guides and deposits, saved cars, requests, owner tools, and photo uploads. **Bugatti Divo is buy-only.** No payments are taken.

## Put it on Vercel

1. In [Vercel](https://vercel.com/new), choose **Add New → Project** and import `annan-house-school/royalwheels`.
2. Keep **Next.js** and the default root folder. The repository supplies install/build settings. Use **Node.js 24.x**. Deploy.
3. The car pages work straight away. To enable accounts and saved requests, open **Storage**, connect **Neon Postgres**, and make sure it supplies `DATABASE_URL` to this project. The app creates its tables on the first request.
4. For new photo uploads, connect a **private Vercel Blob store**. It supplies `BLOB_READ_WRITE_TOKEN`. Existing car photos are included and work without Blob.
5. Before opening signups, add `OWNER_EMAIL` and a unique `OWNER_PASSWORD` of at least 12 characters in **Settings → Environment Variables**. These are the shop owner's sign-in details. Public signup cannot use the reserved owner email. Set both before anyone creates accounts.
6. Redeploy after changing storage or environment variables. Set them for each environment you use. Use separate databases/stores for previews if you want preview changes kept away from live data.

Once GitHub is linked, Vercel builds future pushes to `main` automatically. No build output needs to be committed. This repository has not itself created a Vercel project or connected storage.

## Accounts and data

This independent version uses email/password accounts instead of ChatGPT-host sign-in. Passwords use salted scrypt hashes. Sessions use random tokens in HttpOnly, SameSite cookies; only token hashes are saved. Cookies are Secure on Vercel. Sign-in attempts are limited in the database. Request data is scoped to each signed-in user; owner tools check the server session. Client-provided prices and deposits are never trusted.

Emails are **not verified**. There is no email delivery or password-reset flow. Shop requests appear in the owner's request list. The owner's email/password are set by the host; an email match alone never grants owner rights. After changing owner credentials, clear the `shop-owner` sessions in the database to revoke existing owner sessions immediately (changing owner email also revokes them automatically).

Customer photo uploads stay private to their owner and the shop owner until the shop owner adds that photo to a published car. Uploads accept JPG/PNG/WebP up to 4 MB, below Vercel's request size limit. Existing photos are model examples, as explained on the site's photo page.

No ChatGPT-host database, accounts, requests, or uploaded files are copied to Vercel. The new store starts empty with the included car catalogue. The original hosted Sites site is unchanged. Car prices remain guides and rental requests need the shop's agreement.

Without a connected database on Vercel, the catalogue remains visible, and account/request writes fail clearly. **There is no serverless local-file fallback that could lose user saves.** Missing photo storage only prevents new uploads.

## Run and check locally

Requires Node.js 24.x.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. With no cloud settings, local saves and photos live in the ignored `.data/` folder. You can set the variables from `.env.example` in `.env.local` to use cloud stores instead. Never commit keys, passwords, records, or `.data/`.

```sh
npm run build
npm test
npm start
```

`npm test` includes the production-server checks, so build first. Tests use temporary local storage, not a real cloud account. They check account isolation, owner access, sign-in limits, request pricing, Divo rental rejection, photo privacy, persistence after restart, and missing-storage behavior on Vercel. The managed browser preview only supports the old build tool, so visual checks of this Vercel version were not available here. Cloud Postgres and Blob need a live check after the owner connects them; no cloud credentials are included in this repo.
