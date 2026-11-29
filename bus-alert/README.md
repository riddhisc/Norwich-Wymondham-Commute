# Bus alert emails for Norwich and Wymondham

This sends you an email when a bus you care about is close to your stop. It only
checks during the hours you choose (default 08:00-10:00 and 17:00-20:00, Monday to
Friday, UK time), so you are not emailed all day.

It runs for free on GitHub, on GitHub's computers. Nothing has to be left open on
your phone or laptop.

-------------------------------------------------------------------------------

## 1. What it does, and what it cannot do

How it works, every 5 minutes during the windows:

1. It asks the Bus Open Data Service (the government's free feed of live bus
   positions) where buses are near your stops.
2. It keeps only the routes you listed, ignores readings older than 5 minutes,
   and ignores buses that are heading away from the stop.
3. It works out how far each remaining bus is from the stop, and turns that into
   a rough number of minutes.
4. If the bus is within your warning time (default 8 minutes), it emails you.
5. It remembers it has emailed you about that bus, so you do not get a stream of
   repeats. The same bus will not trigger another email for 30 minutes.

What it cannot do:

- **It does not know official arrival times.** The feed has positions only. The
  minutes shown are straight-line distance divided by an assumed average speed
  (18 km/h by default). Traffic, traffic lights and winding roads mean it can be
  off by several minutes. Treat it as "a bus on your route is close", not a
  promise.
- **It only sees buses whose operator publishes live positions to the feed.** If
  a route never shows up, see Troubleshooting.
- **GitHub can run late.** Scheduled jobs on GitHub are sometimes delayed by a few
  minutes, and at busy times occasionally skipped. This is why the warning
  defaults to 8 minutes rather than 2.
- **It cannot send text messages or phone push notifications.** Email only. Most
  phone mail apps will notify on a new email, which gets you most of the way.

-------------------------------------------------------------------------------

## 2. What is in this folder

| File | What it is |
|---|---|
| `bus_alert.py` | The program. You never need to edit it. |
| `config.json` | Your settings: routes, stops, time windows. This is the one file you edit. |
| `.github/workflows/bus-alert.yml` | Tells GitHub to run the program every 5 minutes in the morning and evening. |
| `sample.xml` | A fake bus feed used for testing on your own computer. |
| `README.md` | This guide. |

Keep the folder structure as it is. The file `bus-alert.yml` must stay inside
`.github/workflows/`, or GitHub will not find it.

-------------------------------------------------------------------------------

## 3. What you need

- A free **GitHub** account (https://github.com).
- A free **Bus Open Data Service** account for the API key.
- An **email account** the program can send from. Gmail works well. You will
  also need the address where alerts should arrive. It can be the same one.
- The **route numbers** and **stops** he uses, and the times of day he travels.

No programming knowledge is needed. Expect about 15 to 20 minutes.

-------------------------------------------------------------------------------

## 4. Setup, step by step

### Step 1: Get the bus data key

1. Go to https://data.bus-data.dft.gov.uk/account/signup/ and create an account.
2. Log in, open your account settings, and find the **API key**.
3. Copy it somewhere safe. It is a long string of letters and numbers. Treat it like
   a password.

### Step 2: Find each stop's coordinates

You need the latitude and longitude of every stop you want to watch.

1. Open https://bustimes.org and search for the stop. Pick the exact stop, and make
   sure it is the correct side of the road for his direction of travel.
2. On the stop page, click **Map**. The web address will change to something like
   `https://bustimes.org/map#16/52.630154/1.298828`.
3. The two numbers after `16/` are the coordinates: **52.630154** is the latitude
   and **1.298828** is the longitude.
4. Also note the stop code on the stop page. It looks like `2900N12248`. It is used
   to put a "live times" link in the email.

Tip: stop pages say "adjacent" or "opposite" a landmark. The two stops at the same
landmark are on opposite sides of the road. Check which one the bus actually uses
for his direction of travel, or you will be alerted about buses going the wrong way
(the optional heading setting in Step 3 can help with that).

### Step 3: Edit config.json

Open `config.json` in any text editor (Notepad is fine). Replace the example with
his real details. Here is a worked example with two watches:

    {
      "timezone": "Europe/London",
      "windows": [
        { "start": "08:00", "end": "10:00" },
        { "start": "17:00", "end": "20:00" }
      ],
      "days": ["Mon", "Tue", "Wed", "Thu", "Fri"],
      "minutes_before": 8,
      "avg_speed_kmh": 18,
      "max_distance_km": 3,
      "max_age_minutes": 5,
      "watches": [
        {
          "name": "Morning bus to work",
          "line": "11",
          "stop_name": "Wymondham, opposite Waitrose",
          "stop_code": "2900W5873",
          "lat": 52.5700,
          "lon": 1.1100,
          "heading": null,
          "heading_tolerance": 70
        },
        {
          "name": "Evening bus home",
          "line": "11",
          "stop_name": "Norwich Upper King Street (Stop CP)",
          "stop_code": "2900N12248",
          "lat": 52.630154,
          "lon": 1.298828,
          "heading": null,
          "heading_tolerance": 70
        }
      ]
    }

(The Wymondham coordinates above are placeholders to show the layout. Use the real
ones from the stop's bustimes.org Map link.)

What each setting means:

| Setting | Meaning |
|---|---|
| `timezone` | Leave as `Europe/London`. Clock changes are handled for you. |
| `windows` | The times of day when alerts are allowed, 24-hour clock. Add or remove windows as you like. Format is `HH:MM`. |
| `days` | Days of the week alerts are allowed. Use `Mon` `Tue` `Wed` `Thu` `Fri` `Sat` `Sun`. |
| `minutes_before` | Email when the bus is estimated to be this many minutes away or closer. Keep at 8 or more because of GitHub delays. |
| `avg_speed_kmh` | Assumed bus speed for the estimate. Lower (for example 14) gives earlier warnings in busy town traffic. Higher (for example 25) suits fast open roads. |
| `max_distance_km` | Ignore buses further than this from the stop. |
| `max_age_minutes` | Ignore position readings older than this. |
| `line` | The route number as shown on the front of the bus, for example `11`, `14A`, `X29`. |
| `stop_name` | Used in the email subject and text. Any name you like. |
| `stop_code` | The bustimes.org code, used for the live-times link. Optional but useful. |
| `lat`, `lon` | The stop's coordinates from Step 2. |
| `heading` | Optional. See below. Use `null` to switch it off. |
| `heading_tolerance` | How many degrees either side of `heading` still counts. |

**The optional `heading` setting.** The program already ignores buses that are driving
away from the stop. If you still get alerts for buses going the other way, set
`heading` to the compass direction a bus is travelling as it passes the stop: 0 is
north, 90 is east, 180 is south, 270 is west. For example, a bus passing heading
south-east would use `135`. Leave it as `null` if you are not sure.

**Watching the same route at two stops** (morning and evening) is done by adding a
separate entry for each stop, as in the example. Alerts only run inside the
windows, so you can safely list both. If you want each stop to alert only at its own
time of day, say so and the config can be extended.

Be careful to keep the punctuation exactly: commas between entries, no comma after the
last item in a list, quote marks around text. If you break it, the program will tell
you "invalid JSON". Pasting the file into https://jsonlint.com will point at the
mistake.

### Step 4: Put the files on GitHub

1. Log in to GitHub and click **New repository** (the green button, or the + menu).
2. Name it something like `bus-alerts`. Choose **Private**. Click **Create repository**.
3. On the new repository page, click **uploading an existing file**.
4. Unzip `bus-alert.zip` on your computer, open the `bus-alert` folder, and drag in
   its **contents**, including the hidden `.github` folder. If your computer hides
   folders starting with a dot, either show hidden files first, or instead use
   **Add file > Create new file** on GitHub, type the name
   `.github/workflows/bus-alert.yml` (typing the slashes makes the folders), and paste
   in the contents of that file.
5. Click **Commit changes**.

Check: on the repository page you should see `bus_alert.py`, `config.json`, and a
`.github` folder containing `workflows/bus-alert.yml`.

### Step 5: Add the secrets

Secrets are private settings. Nobody who can see the repository can read them.

1. In the repository, click **Settings**.
2. In the left menu, click **Secrets and variables**, then **Actions**.
3. Click **New repository secret** and add each of these, one at a time:

| Name | Value |
|---|---|
| `BODS_API_KEY` | The key from Step 1. |
| `SMTP_HOST` | The mail server. Gmail: `smtp.gmail.com` |
| `SMTP_PORT` | `465` (works with Gmail). |
| `SMTP_USER` | The email address that will send the alerts. |
| `SMTP_PASS` | The password for sending. For Gmail this is an **App Password**, not your normal password (see below). |
| `EMAIL_TO` | The address that receives alerts. Can be the same as `SMTP_USER`. |

**Gmail App Password:**
1. Open your Google Account, then Security.
2. Turn on **2-Step Verification** if it is not already on. App passwords need it.
3. Search for **App passwords**, create one named "bus alerts", and copy the 16
   characters it shows you. Paste that as `SMTP_PASS`, without spaces.

Other providers: use whatever SMTP settings your provider lists for sending mail.
Port 465 uses an encrypted connection from the start; port 587 is also supported.
Some providers, including some Microsoft accounts, have switched off simple
username-and-password sending. If yours has, use a Gmail account for sending instead.

### Step 6: Test it

1. In the repository click **Actions**. If GitHub asks, click the button to enable
   workflows.
2. Click **Bus alert** in the left list, then **Run workflow**, then the green
   **Run workflow** button.
3. Wait about 30 seconds and click the new run, then **check**, then **Check buses**
   to read the output.

What you should see:

- Outside the windows: `Outside alert windows (Thu 12:00). Nothing to do.` That is a
  success. It means the program is running and the time check works.
- Inside the windows: `123 vehicles read, 0 alerts` (the number will differ). That means it
  reached the bus feed. An email only follows when a watched bus is close.
- A red cross: open it and read the message. See Troubleshooting below.

To prove email delivery before relying on it, temporarily set `minutes_before` to `60` and
`max_distance_km` to `10` in `config.json` during a time window while a bus on your route is running,
then run the workflow. When you have your test email, put the values back.

-------------------------------------------------------------------------------

## 5. Running a test on your own computer (optional)

This needs Python 3.9 or newer (check with `python3 --version`). From the folder:

    python3 bus_alert.py --xml sample.xml --now "2026-11-26 08:30" --dry-run

This reads the fake feed and prints what it would have emailed, without sending
anything. `--now` pretends it is that UK time, so you can test the time windows.
Try `--now "2026-11-26 12:00"` to see it stay quiet outside the windows. The
included sample data matches the example Upper King Street stop and route 11, so
change `config.json` back to that to reproduce the test, or make your own sample.

-------------------------------------------------------------------------------

## 6. Running costs and limits

- Everything used here is free: the bus data, GitHub, and Gmail sending.
- GitHub's free plan has included 2,000 minutes of scheduled-job time per month for
  private repositories (check GitHub's billing page, since this can change). Each
  check is billed as at least one minute. With the default schedule (every 5 minutes
  across 7 hours per weekday, to cover both summer and winter time), that is roughly
  1,800 to 1,900 minutes a month, which is close to the limit.
- To use fewer minutes, edit the `cron` line in `.github/workflows/bus-alert.yml`.
  Changing `*/5` to `*/10` roughly halves usage but means a bus could pass between
  checks, so also raise `minutes_before` to at least 12. Or narrow the hours to just
  the ones he travels in.
- A **public** repository has no such limit, but then anyone can read `config.json`
  (your stop locations and routes). The secrets stay private either way.
- GitHub switches off scheduled runs in a repository that has had no activity for 60
  days. If the emails stop, go to Actions and re-enable the workflow.

The workflow's `cron` times are in UTC, not UK time. It runs at 07:00-09:59 and 16:00-19:59
UTC, which covers the UK windows in both winter and summer. `bus_alert.py` then applies
your real UK windows, so any extra runs just print "Outside alert windows".

-------------------------------------------------------------------------------

## 7. Troubleshooting

**The run shows a red cross.** Click into it and read the last lines.

| Message | Likely cause and fix |
|---|---|
| `BODS_API_KEY is not set` | The secret is missing or misspelled. Names must match exactly, in capitals. |
| `HTTP Error 401` or `403` from the data site | The API key is wrong or not activated. Copy it again from your account. |
| `Expecting ',' delimiter` or `JSONDecodeError` | A typo in `config.json`. Check commas and quotes at the line number shown. |
| `KeyError: 'SMTP_USER'` or similar | An email secret is missing. Add it in Step 5. |
| `SMTPAuthenticationError` | Wrong password. For Gmail it must be an App Password, not your normal one. |
| Timeout or connection errors | Usually temporary. The next scheduled run tries again. |

**`0 vehicles read` during the day.** The feed returned nothing near your stops. Check
that your `lat` and `lon` are the right way round (latitude is about 52, longitude about
1 for Norwich) and not swapped, and that the API key works.

**Vehicles are read but never any alerts.**
- Check the `line` matches what is shown on the front of the bus, for example `14A` not `14`.
- Not every bus operator publishes live positions. If the route you want is absent
  from the feed, the program cannot see it, and the live-times link in the email is
  your fallback.
- Try raising `max_distance_km` or `minutes_before`, or `avg_speed_kmh` so the estimate is
  more generous, then check again while a bus is nearby.
- A bus is skipped if its last position reading is older than `max_age_minutes`.

**Alerts for buses going the wrong way.** Use the `heading` setting in Step 3, or pick
the stop on the correct side of the road.

**Too many or too few emails.** Duplicates are held back for 30 minutes per bus. The
record of what was sent is kept in a GitHub cache, which can occasionally be cleared, so an
occasional repeat is harmless. To change how early or late the warning comes, change
`minutes_before`.

**Emails land in spam.** Mark one as "not spam" once. Sending from and to the same Gmail
address usually avoids this.

-------------------------------------------------------------------------------

## 8. Stopping, pausing or changing it

- **Pause:** Actions tab, Bus alert, the three dots menu, **Disable workflow**.
- **Change stops, routes or times:** edit `config.json` on GitHub (open the file,
  click the pencil icon, then **Commit changes**). It takes effect on the next run.
- **Stop completely:** delete the repository (Settings, then Danger Zone at the
  bottom). Your API key and secrets go with it.
- **Rotate a password:** if you think the Gmail App Password or API key has leaked,
  revoke it at its source and update the secret on GitHub.

-------------------------------------------------------------------------------

## 9. Privacy

The program only sends bus positions it reads from the public feed, and your own
email details, to the email provider you choose. Nothing about you is sent anywhere
else. Keep the repository private if you do not want your stops and routes visible.

## 10. Morning weather email (optional)

`weather_brief.py` emails a short briefing at about 07:00 UK time on weekdays, for example:
"Good morning, Prasad. It's showery, windy today. Heading to work: ... Heading home: rain likely 17:00-19:00 ... Take an umbrella."

- Data comes from Open-Meteo, which is free and needs no key.
- It uses the same SMTP secrets as the bus alerts. The workflow is `.github/workflows/weather-brief.yml` (about 1 minute a day, so it barely touches your free minutes).
- Settings are in the `weather` block of `config.json` (name, coordinates, the "heading to work" (morning, Norwich to Wymondham) and "heading home" (evening, Wymondham to Norwich) hours).
- Try it without sending: `python3 weather_brief.py --dry-run` (or `--json sample_weather.json` to test offline).
- To send one now, open the Actions tab, pick `weather-brief` and press Run workflow.

## 11. Direction note (Prasad lives in Norwich, office in Wymondham)

- Morning = Norwich to Wymondham ("Heading to work"). Evening = Wymondham to Norwich ("Heading home").
- The bus-alert watch in `config.json` is at Upper King Street, Norwich, which is the right place for the MORNING bus. For the EVENING bus you need a second watch at the Wymondham stop he uses. Add it to `watches` with that stop's latitude and longitude (copy them from the stop's page on bustimes.org). I did not add one because I could not confirm the coordinates.
- Stop codes and routes (11, 11A, 14, 6, 60) were checked on 28 Nov 2026 against bustimes.org, which publishes the government's Bus Open Data and NaPTAN stop data.
