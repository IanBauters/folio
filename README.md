# Folio • Synology

A bilingual sheet music library for home and school. Install from GitHub with **DSM Task Scheduler**. The home pilot uses the public `develop` image. Install Container Manager and sign in to the Tailscale package on DSM first. Use an authorized private tailnet. You can do the entire installation in DSM.

## Choose Home or School

| Mode | Installation setting | What you see |
|---|---|---|
| Home · Thuis | `FOLIO_MODE=home` | Personal collection. No grades in the filters, search results, details or upload form. |
| School · School | `FOLIO_MODE=school` | Conservatorium Kortrijk branding, grade filters and grade selection for each part. |

**Already running Folio?** After Watchtower installs the update, refresh Folio and choose **Super admin → Bibliotheekmodus → Thuis → Opslaan** or **Super admin → Library mode → Home → Save**. This changes the whole library on that NAS. Refresh any other open tabs. The setting persists in the catalogue and takes precedence over the installation default. Switch back to School to see saved grades again. Both modes keep the same accounts, ownership rules and instrument permissions.

The task below starts in Home mode. For the conservatory change `export FOLIO_MODE=home` to `export FOLIO_MODE=school`. Choose the update channel separately. The Docker image defaults to school for existing installations without a setting. Compose reads FOLIO_MODE from .env. Custom image builds can set `--build-arg FOLIO_MODE=home` if no runtime setting is supplied.

## Install once using Task Scheduler

1. Open **Control Panel → Task Scheduler → Create → Scheduled Task → User-defined script**. In Dutch, open **Configuratiescherm → Taakplanner**.
2. On **General**, name it **Install Folio**, select **root** and untick **Enabled**. You will run it manually once.
3. On **Task Settings**, paste the block below into **User-defined script**. Replace **CHANGE_ME** with a unique random password of at least 20 letters and digits. Keep the quotes. Save the password in your password manager.
4. Save the task, select it and click **Run**. Check the task result and look for the running **folio** container in Container Manager. After a successful install delete the saved task because it contains your password. Folio will restart automatically with Docker.

```sh
set -eu
export ADMIN_PASSWORD='CHANGE_ME'
export FOLIO_TAG=develop
export FOLIO_MODE=home
export FOLIO_ACCESS=tailscale
file=$(mktemp)
trap 'rm -f "$file"' EXIT
curl -fsSL --retry 3 'https://raw.githubusercontent.com/IanBauters/folio/95d64f4b03360f503a940316adc4c1ff12dc8d1c/synology/install.sh' -o "$file"
echo "02b5e4558e3d5b3ef112a9d85e149e46e302cbfe78336590d3ebba2d9c6e56f2  $file" | sha256sum -c -
sh "$file"
```

[Review the installer](synology/install.sh). The task verifies a pinned copy before executing it. If verification fails, stop and check this page for the current task. The image tag continues to receive updates independently.

### What gets installed

- **Folio** runs at `127.0.0.1:8095` on the NAS. The named Docker volume `folio_catalogue` holds the database, sheet music and recordings. Keep it when updating and include it in backups.
- **Existing Watchtower** is detected by container name or image. Folio opts in with the Watchtower enable label. Check that existing scope, name filters and monitor-only settings allow updates for the container named `folio`. Your current schedule stays in effect.
- **No existing Watchtower** means the task also starts `folio-watchtower` with a Folio-only scope, checking daily at **04:00 Europe/Brussels**. The updater uses the Docker socket, which grants broad control of the NAS Docker engine. Check its logs for compatibility, particularly on Docker API versions older than 1.43.
- Repeating the task preserves an existing scheduler installation and password. It stops on conflicting containers, a stopped updater or a pre-existing unattached catalogue. If you have an earlier Compose deployment, keep it and its volume in place. Do not remove data to work around an installation error.

## Open Folio

With Tailscale connected, open the URL printed by the task, such as **http://100.101.102.103:8095**. Substitute the NAS Tailscale IPv4 address. Bookmark this link on each approved device. No DSM reverse proxy, browser certificate or inbound router port is required.

The task uses [Tailscale Serve TCP forwarding](https://tailscale.com/docs/reference/tailscale-cli/serve) in the background. Docker listens on NAS loopback only. HTTP login cookies use LOCAL_HTTP=1 because the encrypted connection between devices is provided by Tailscale. Never expose this HTTP configuration through Funnel, a public port, or an unrestricted LAN listener. If Serve asks for approval, contact the tailnet administrator. To remove this one forwarding rule, run `/var/packages/Tailscale/target/bin/tailscale serve --tcp=8095 off` in a one-time root task.

**School use:** Obtain IT approval and use a school-managed network. Limit teacher access to the Folio host on TCP 8095. Review broader existing grants and ACLs before adding users. The network policy controls reachability. Folio accounts control instruments and downloads. Remove access in both places when someone leaves.

**Previous installations:** Watchtower updates images only. An existing HTTPS-only scheduler installation will be left unchanged. For an older installation, back up the catalogue first. The Folio container needs LOCAL_HTTP=1 with the same loopback port and /data volume. Only after changing the environment and restarting Folio, rerun the task to configure Tailscale. Never delete the catalogue volume. For a new installation behind an existing HTTPS gateway, use FOLIO_ACCESS=loopback instead.

1. Sign in as admin. In Leerkrachten / Teachers choose Nieuwe leerkracht / New teacher. Give each teacher a unique username, password of 12 or more characters and one or more instruments. Save. Changing assignments ends that teacher's existing sessions. Clear all instruments to remove catalogue access. The names admin and teacher are reserved.
2. Under Toevoegen / Upload select files together. Include a PDF for easy viewing. Check the title, composer, instruments and levels. For one piano with four hands add two Piano parts, both marked four hands. For each recording add MP3, WAV, FLAC or M4A. A MusicXML or MXL file up to 12 MB can suggest metadata. Review suggestions before saving. For PDF alone, enter details manually. Select an existing score and choose Bewerken / Edit to attach more files or correct the grades.
3. Back up the entire catalogue Docker volume with the service stopped. It contains both the database and uploaded files. Test restoration before relying on it. Do not remove the volume on upgrades.

## For teachers • Voor leerkrachten

Je ziet meteen de partituren voor jouw instrumenten. In schoolmodus kun je een graad kiezen. Kies **Ook met** voor samenspel. Klik op **Bekijk partituur** om te lezen of op **Download PDF** om te bewaren. Het hartje bewaart een favoriet in deze browser. Klik op je naam om af te melden.

Your library already shows your instruments. In School mode, choose a grade or use **Also with** to find a duet. Select **View score** to read, or **Download PDF** to save. Hearts save favourites in this browser. Select your username to sign out.

## Eigendom en archief • Ownership & archive

Only the super admin can manage ownership. Select School or one teacher when uploading. Home preselects Personal collection for new uploads. Ownership covers one arrangement and all its PDFs, editable scores and recordings. Keep material with different owners in separate arrangements. Instrument assignments still determine which active arrangements a teacher sees.

**First update:** Existing scores stay active under **Niet toegewezen / Unassigned**. Open **Eigendom en archief / Ownership & archive**, select existing titles and use **Eigenaar wijzigen / Change owner** to assign them in batches. Complete this before processing departures. Back up the entire catalogue first.

**When a teacher leaves:** Select their name under **Leerkrachten / Teachers**, open **Eigendom en vertrek beheren / Manage ownership and departure**, then **Leerkracht vertrekt / Teacher leaving**. Check the titles and confirm. This ends their sessions, blocks sign-in and disables every active arrangement they own. Other owners are unaffected. Previously downloaded files and open copies cannot be recalled.

**Later:** In the disabled tab, select one or more scores to restore or permanently delete. Restoring immediately makes them available to matching instruments again. Reactivating the account is separate. Delete removes catalogue records and attached files from live storage. Enter DELETE followed by the displayed count to confirm. If storage cleanup fails, use Retry file cleanup. Manage backup retention separately. There is no scheduled deletion. Never roll back to a build without ownership enforcement on a live catalogue as it ignores disabled status and blocked accounts.

## Limits

A single matching part grants access to the whole arrangement, including recordings and editable files. Teachers cannot change shared data. Downloads already made cannot be withdrawn. Uploaded cards use stylised covers. Browser support determines PDF and audio playback. No PDF notation recognition or in-browser notation editing. A failed upload may leave a partial record. There is no password recovery, account lockout or audit trail. Use this as a staff pilot with non-sensitive test material pending IT review, load tests and backup verification.

Run `python3 test_access.py` from this folder to check server authorisation without Docker. For a local-only sample server, run `DEMO=1 DATA=./demo-data python3 app.py` and visit http://127.0.0.1:8095. Demo mode bypasses passwords for the built-in admin and teacher. Never enable it on a shared server or use a real data directory.

## Release channels and recovery

Successful builds on main publish `ghcr.io/ianbauters/folio:develop` and a commit-specific tag. After home testing, publish a regular [release](https://github.com/IanBauters/folio/releases/new) such as v0.1.0 at the tested commit. Wait for [Actions](https://github.com/IanBauters/folio/actions) to promote that image to `latest` before using FOLIO_TAG=latest in a new conservatory installation. A prerelease does not update latest.

Keep the installer task separate from updates. Watchtower replaces the container using its current image tag. Configuration and updater changes require manual review. Back up the entire catalogue volume while Folio is stopped and verify restoration on a test system. To roll back, pause updates, recreate the application with the previous compatible version tag and the same volume, and restore the matching backup if required. There is no automatic rollback.
