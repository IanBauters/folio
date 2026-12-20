# Folio • Synology pilot

A bilingual teacher library for the DS723+ and DS225+. Start with test data at home.

## Publish from GitHub

1. Push the complete project including .github/workflows/folio.yml to main in [IanBauters/folio](https://github.com/IanBauters/folio). Keep real sheet music, passwords and recordings off GitHub.
2. Check [Actions](https://github.com/IanBauters/folio/actions). Successful main builds publish ghcr.io/ianbauters/folio:develop and a commit tag. If denied, check Actions permissions and package access.
3. For anonymous pulls, explicitly make the container package public in GitHub package settings only if you intend to distribute the application image. The database, scores and credentials live on the NAS. For a private package see below.
4. Test develop at home. In [Releases](https://github.com/IanBauters/folio/releases/new) create a new tag such as v0.1.0 on that exact successful main commit and publish a regular release. The workflow promotes its existing image to the version tag and latest. Drafts and prereleases do not update latest. Wait for the release workflow before installing latest. Use a fresh version number each time.

## Install on each Synology

1. Download the [source ZIP](https://github.com/IanBauters/folio/archive/refs/heads/main.zip) and extract it. Create a NAS folder such as /volume1/docker/folio. Choose **one** file and copy it there as compose.yaml.
   - Already running Watchtower? Use the root compose.yaml. It opts Folio in via its enable label. Check your existing scope, name filters, schedule, registry access and monitor-only settings. If using a custom scope, add its matching scope label to Folio.
   - No Watchtower yet? Use synology/with-watchtower.yaml. This deploys Nick Fedor Watchtower 1.25.1 with the folio scope at 04:00 Europe/Brussels daily. Only Folio is opted in. The Docker socket grants the updater host-level control despite its filters. Check the server API with `docker version`. The updater documents testing on API 1.43 or later. Check its logs on older installations.
2. Copy synology/settings.example beside compose.yaml as .env and set a unique random ADMIN_PASSWORD of at least 20 letters and digits. Set FOLIO_TAG to develop at home or latest at the conservatory. Restrict access to this folder.
3. In **Container Manager → Project → Create** select the folder, name the project folio, use the existing compose.yaml and start it. Alternatively via SSH in that folder run `sudo docker compose -p folio -f compose.yaml up -d`. Keep the same project name for future updates to reuse the catalogue. If migrating an existing deployment, back it up and use its original project name.

## Private registry option

Use a GitHub personal access token (classic) with only read:packages for an account permitted to pull Folio. Do not commit the token or put it in compose.yaml. In the dedicated updater file uncomment the registry/config.json mount. For an existing Watchtower configure its own registry credentials separately. Use SSH in the NAS project folder instead of the DSM startup step. Enter the token at the login password prompt.

```sh
sudo mkdir -p registry
sudo chmod 700 registry
sudo docker --config "$PWD/registry" login ghcr.io -u IanBauters
sudo docker --config "$PWD/registry" compose -p folio -f compose.yaml pull
sudo docker --config "$PWD/registry" compose -p folio -f compose.yaml up -d
```

Keep registry/config.json private and recreate the updater after rotating tokens.

## Updates and recovery

Check the updater logs for registry or Docker API errors. Watchtower pulls changes to the chosen tag and briefly restarts Folio. It retains the catalogue volume. Review release notes for changes to Compose files, settings or the pinned updater, which need manual updates. Restrict writes to main and release creation because these can deploy code to the NAS.

Before a release, stop Folio, back up the entire catalogue volume, then restart it. Keep a separate protected copy of .env. Verify restoration on the test NAS. For rollback, pause updates for Folio, set FOLIO_TAG to a previously tested version and recreate Folio in the same project. Restore the matching backup if a database change requires it. Resume the normal channel after a fix. No automatic rollback is configured.

## First use

1. Check that the Folio container is healthy.
2. Set up HTTPS on DSM.
3. The server listens on the NAS loopback address at port 8095. Route a dedicated HTTPS hostname through your NAS reverse proxy to http://127.0.0.1:8095. Keep access on the staff network. Set upload limits at the proxy to accommodate files up to 150 MB. Use the HTTPS URL in the browser. The session cookie requires HTTPS.
4. Sign in as admin. In Leerkrachten / Teachers choose Nieuwe leerkracht / New teacher. Give each teacher a unique username, password of 12 or more characters and one or more instruments. Save. Changing assignments ends that teacher's existing sessions. Clear all instruments to remove catalogue access. The names admin and teacher are reserved.
5. Under Toevoegen / Upload select files together. Include a PDF for easy viewing. Check the title, composer, instruments and levels. For one piano with four hands add two Piano parts, both marked four hands. For each recording add MP3, WAV, FLAC or M4A. A MusicXML or MXL file up to 12 MB can suggest metadata. Review suggestions before saving. For PDF alone, enter details manually. Select an existing score and choose Bewerken / Edit to attach more files or correct the grades.
6. Back up the entire catalogue Docker volume with the service stopped. It contains both the database and uploaded files. Test restoration before relying on it. Do not remove the volume on upgrades.

## For teachers • Voor leerkrachten

Je ziet meteen de partituren voor jouw instrumenten. Kies eventueel een graad. Kies **Ook met** voor samenspel. Klik op **Bekijk partituur** om te lezen of op **Download PDF** om te bewaren. Het hartje bewaart een favoriet in deze browser. Klik op je naam om af te melden.

Your library already shows your instruments. Choose a grade or use **Also with** to find a duet. Select **View score** to read, or **Download PDF** to save. Hearts save favourites in this browser. Select your username to sign out.

## Eigendom en archief • Ownership & archive

Only the super admin can manage ownership. Select School or one teacher when uploading. Ownership covers one arrangement and all its PDFs, editable scores and recordings. Keep material with different owners in separate arrangements. Instrument assignments still determine which active arrangements a teacher sees.

**First update:** Existing scores stay active under **Niet toegewezen / Unassigned**. Open **Eigendom en archief / Ownership & archive**, select existing titles and use **Eigenaar wijzigen / Change owner** to assign them in batches. Complete this before processing departures. Back up the entire catalogue first.

**When a teacher leaves:** Select their name under **Leerkrachten / Teachers**, open **Eigendom en vertrek beheren / Manage ownership and departure**, then **Leerkracht vertrekt / Teacher leaving**. Check the titles and confirm. This ends their sessions, blocks sign-in and disables every active arrangement they own. Other owners are unaffected. Previously downloaded files and open copies cannot be recalled.

**Later:** In the disabled tab, select one or more scores to restore or permanently delete. Restoring immediately makes them available to matching instruments again. Reactivating the account is separate. Delete removes catalogue records and attached files from live storage. Enter DELETE followed by the displayed count to confirm. If storage cleanup fails, use Retry file cleanup. Manage backup retention separately. There is no scheduled deletion. Never roll back to a build without ownership enforcement on a live catalogue as it ignores disabled status and blocked accounts.

## Limits

A single matching part grants access to the whole arrangement, including recordings and editable files. Teachers cannot change shared data. Downloads already made cannot be withdrawn. Uploaded cards use stylised covers. Browser support determines PDF and audio playback. No PDF notation recognition or in-browser notation editing. A failed upload may leave a partial record. There is no password recovery, account lockout or audit trail. Use this as a staff pilot with non-sensitive test material pending IT review, load tests and backup verification.

Run `python3 test_access.py` from this folder to check server authorisation without Docker. For a local-only sample server, run `DEMO=1 DATA=./demo-data python3 app.py` and visit http://127.0.0.1:8095. Demo mode bypasses passwords for the built-in admin and teacher. Never enable it on a shared server or use a real data directory.
