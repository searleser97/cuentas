# Cuentas

Static page to assign each credit-card transaction to Sergio / Abi / Joint, backed by a private Google Sheet.

- Signs in with Google (OAuth Web client, token flow). No secrets in this repo: the OAuth client ID and sheet ID in `config.js` are public identifiers; access is enforced by Google sign-in and the sheet's sharing settings.
- Reads and writes the `Transacciones` tab through the Google Sheets API from the browser.

## Run your own copy

The owner's hosted copy is private and not for public use: it only works for the owner's accounts. If you like the idea, run your own copy with your own Google project:

1. Fork this repo.
2. In the fork: Settings → Pages → deploy from the default branch. Note the URL (`https://<you>.github.io/<repo>/`).
3. In [Google Cloud Console](https://console.cloud.google.com/) create a project and enable the **Google Sheets API** and **Google Drive API**.
4. OAuth consent screen: user type **External**; then **Publish to production** (or add your accounts as test users).
5. Credentials → Create OAuth client ID → **Web application**. Add your Pages URL (origin only, no path, e.g. `https://<you>.github.io`) as an authorized JavaScript origin.
6. Edit `config.js` in your fork:
   - `CLIENT_ID`: the client ID from step 5.
   - `SHEET_ID`: leave `""` so the first sign-in creates the spreadsheet and the "Cuentas inbox" Drive folder.
   - `TAB`: keep `"Transacciones"`.
   - `ALLOWED_HASHES` (optional): list of SHA-256 hashes of allowed lowercase emails. Empty `[]` or missing = any signed-in account passes. Hash an email with:
     `printf '%s' 'you@example.com' | sha256sum`
7. Commit, wait for Pages to rebuild, open your URL and sign in.
