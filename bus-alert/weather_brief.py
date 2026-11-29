#!/usr/bin/env python3
"""Email a plain-English Norwich weather briefing for the commute.

Data: Open-Meteo (free, no API key). Run in the morning for "heading in" and
"heading home" outlooks, or any time with --dry-run to print it.

Environment: SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASS EMAIL_TO (not needed with --dry-run)
"""
import argparse, json, os, smtplib, urllib.request
from datetime import datetime
from email.message import EmailMessage
from zoneinfo import ZoneInfo

URL = ("https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
       "&current=temperature_2m,precipitation,weather_code,wind_speed_10m"
       "&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m"
       "&wind_speed_unit=mph&timezone=Europe%2FLondon&forecast_days=1")

RAIN_CODES = set(range(51, 68)) | set(range(80, 83)) | {95, 96, 99}
SNOW_CODES = set(range(71, 78)) | {85, 86}


def describe(code):
    if code in SNOW_CODES: return "snowy"
    if code in (95, 96, 99): return "stormy"
    if code in RAIN_CODES: return "rainy" if code in (63, 65, 66, 67, 81, 82) else "showery"
    if code in (45, 48): return "foggy"
    if code in (0, 1): return "clear"
    if code == 2: return "partly cloudy"
    return "cloudy"


def fetch(cfg):
    u = URL.format(lat=cfg["lat"], lon=cfg["lon"])
    with urllib.request.urlopen(u, timeout=30) as r:
        return json.load(r)


def window(data, h0, h1):
    """Summarise hours h0 <= h < h1 of today."""
    h = data["hourly"]
    idx = [i for i, t in enumerate(h["time"]) if h0 <= int(t[11:13]) < h1]
    if not idx:
        return None
    pop = max(h["precipitation_probability"][i] or 0 for i in idx)
    mm = sum(h["precipitation"][i] or 0 for i in idx)
    wind = max(h["wind_speed_10m"][i] or 0 for i in idx)
    gust = max(h["wind_gusts_10m"][i] or 0 for i in idx)
    temp = [h["temperature_2m"][i] for i in idx]
    codes = [h["weather_code"][i] for i in idx]
    wet = [h["time"][i][11:16] for i in idx if (h["precipitation"][i] or 0) >= 0.2 or h["weather_code"][i] in RAIN_CODES]
    worst = max(codes, key=lambda c: (c in SNOW_CODES, c in (95, 96, 99), c in RAIN_CODES, c))
    return dict(pop=pop, mm=mm, wind=wind, gust=gust, tmin=min(temp), tmax=max(temp),
                kind=describe(worst), wet_from=wet[0] if wet else None, wet_to=wet[-1] if wet else None)


def windword(w):
    if w["gust"] >= 40 or w["wind"] >= 30: return "very windy"
    if w["gust"] >= 30 or w["wind"] >= 20: return "windy"
    if w["wind"] >= 12: return "breezy"
    return ""


def line(label, w):
    if not w: return "%s: no data." % label
    bits = [w["kind"]]
    if windword(w): bits.append(windword(w))
    s = "%s: %s, %d-%d°C" % (label, ", ".join(bits), round(w["tmin"]), round(w["tmax"]))
    if w["wet_from"]:
        s += ". Rain likely around %s-%s (up to %d%% chance, about %.1f mm)" % (w["wet_from"], w["wet_to"], w["pop"], w["mm"])
    elif w["pop"] >= 30:
        s += ". %d%% chance of rain" % w["pop"]
    else:
        s += ". Looking dry"
    if w["gust"] >= 25: s += "; gusts up to %d mph" % round(w["gust"])
    return s + "."


def build(data, cfg, now):
    ins = window(data, *cfg.get("morning_hours", [8, 10]))
    home = window(data, *cfg.get("evening_hours", [17, 20]))
    day = window(data, 6, 22)
    greet = "Good morning" if now.hour < 12 else "Good afternoon" if now.hour < 18 else "Good evening"
    heads = [describe(max(data["hourly"]["weather_code"][6:22], key=lambda c: (c in RAIN_CODES, c)))]
    if day and windword(day): heads.append(windword(day))
    head = "%s, %s. It's %s today." % (greet, cfg.get("name", "Prasad"), ", ".join(dict.fromkeys(heads)))
    cur = data.get("current", {})
    now_line = "Right now in %s: %s, %d°C, wind %d mph%s." % (
        cfg.get("place", "Norwich"), describe(cur.get("weather_code", 3)), round(cur.get("temperature_2m", 0)),
        round(cur.get("wind_speed_10m", 0)), ", and it is raining" if (cur.get("precipitation") or 0) > 0 else "")
    tips = []
    if (ins and ins["wet_from"]) or (home and home["wet_from"]): tips.append("Take an umbrella or waterproof jacket.")
    if day and windword(day): tips.append("Hold onto the umbrella, it's gusty.")
    if day and day["tmin"] <= 2: tips.append("Near freezing, so wrap up warm.")
    body = "\n".join([head, "", now_line, "", line("Heading to work", ins), line("Heading home", home)] +
                     ([""] + tips if tips else []) + ["", "Forecast by Open-Meteo."])
    subj = "%s: %s%s" % (cfg.get("name", "Prasad"), describe(max(data["hourly"]["weather_code"][6:22], key=lambda c: (c in RAIN_CODES, c))),
                         ", rain on the way home" if home and home["wet_from"] else "")
    return subj, body


def send(subj, body, to_addr):
    m = EmailMessage()
    m["Subject"], m["To"] = subj, to_addr
    m["From"] = os.environ.get("EMAIL_FROM") or os.environ["SMTP_USER"]
    m.set_content(body)
    host, port = os.environ["SMTP_HOST"], int(os.environ.get("SMTP_PORT", "465"))
    s = smtplib.SMTP_SSL(host, port, timeout=30) if port == 465 else smtplib.SMTP(host, port, timeout=30)
    with s:
        if port != 465: s.starttls()
        s.login(os.environ["SMTP_USER"], os.environ["SMTP_PASS"])
        s.send_message(m)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--json", help="read a saved Open-Meteo response instead of calling the API")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    cfg = json.load(open(a.config))
    wc = cfg.get("weather", {"lat": 52.63, "lon": 1.30})
    wc.setdefault("lat", 52.63); wc.setdefault("lon", 1.30)
    data = json.load(open(a.json)) if a.json else fetch(wc)
    now = datetime.now(ZoneInfo(cfg.get("timezone", "Europe/London")))
    subj, body = build(data, wc, now)
    if a.dry_run:
        print("Subject:", subj, "\n\n" + body)
    else:
        send(subj, body, os.environ["EMAIL_TO"])
        print("Emailed:", subj)


if __name__ == "__main__":
    main()
