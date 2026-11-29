#!/usr/bin/env python3
"""Email an alert when a watched bus is close to a stop, inside set time windows.

Data: Bus Open Data Service SIRI-VM live vehicle positions (free API key).
The feed gives positions, not predicted arrival times, so the ETA is a rough
estimate: straight-line distance divided by an assumed average bus speed.

Environment variables:
  BODS_API_KEY                      required unless --xml is used
  SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASS EMAIL_TO   required unless --dry-run
  EMAIL_FROM                        optional, defaults to SMTP_USER
"""
import argparse, json, math, os, smtplib, sys, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from zoneinfo import ZoneInfo

NS = {"s": "http://www.siri.org.uk/siri"}
FEED = "https://data.bus-data.dft.gov.uk/api/v1/datafeed/"
DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


def haversine_km(lat1, lon1, lat2, lon2):
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def bearing_to(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dl = math.radians(lon2 - lon1)
    y = math.sin(dl) * math.cos(p2)
    x = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)
    return (math.degrees(math.atan2(y, x)) + 360) % 360


def angle_diff(a, b):
    return abs((a - b + 180) % 360 - 180)


def in_window(now, cfg):
    if DAYS[now.weekday()] not in cfg.get("days", DAYS):
        return False
    hm = now.strftime("%H:%M")
    return any(w["start"] <= hm < w["end"] for w in cfg["windows"])


def fetch_xml(cfg, key):
    lats = [w["lat"] for w in cfg["watches"]]
    lons = [w["lon"] for w in cfg["watches"]]
    pad = cfg.get("max_distance_km", 3) / 111.0 + 0.01
    box = "%f,%f,%f,%f" % (min(lons) - pad * 1.6, min(lats) - pad, max(lons) + pad * 1.6, max(lats) + pad)
    url = FEED + "?" + urllib.parse.urlencode({"boundingBox": box, "api_key": key})
    with urllib.request.urlopen(url, timeout=40) as r:
        return r.read()


def parse_vehicles(xml_bytes):
    root = ET.fromstring(xml_bytes)
    out = []
    for va in root.iterfind(".//s:VehicleActivity", NS):
        mvj = va.find("s:MonitoredVehicleJourney", NS)
        if mvj is None:
            continue
        def t(path, node=mvj):
            e = node.find(path, NS)
            return e.text.strip() if e is not None and e.text else ""
        try:
            lat = float(t("s:VehicleLocation/s:Latitude"))
            lon = float(t("s:VehicleLocation/s:Longitude"))
        except ValueError:
            continue
        rec = t("s:RecordedAtTime", va)
        try:
            recorded = datetime.fromisoformat(rec.replace("Z", "+00:00"))
        except ValueError:
            recorded = None
        brg = t("s:Bearing")
        out.append({
            "line": t("s:PublishedLineName") or t("s:LineRef"),
            "lineref": t("s:LineRef"),
            "dest": t("s:DestinationName"),
            "vehicle": t("s:VehicleRef"),
            "lat": lat, "lon": lon,
            "bearing": float(brg) if brg else None,
            "recorded": recorded,
        })
    return out


def find_alerts(vehicles, cfg, now_utc):
    alerts = []
    speed = max(cfg.get("avg_speed_kmh", 18), 5)
    for w in cfg["watches"]:
        want = w["line"].strip().lower()
        for v in vehicles:
            if want not in (v["line"].lower(), v["lineref"].lower()):
                continue
            if v["recorded"] is not None:
                age = (now_utc - v["recorded"]).total_seconds() / 60
                if age > cfg.get("max_age_minutes", 5):
                    continue
            d = haversine_km(v["lat"], v["lon"], w["lat"], w["lon"])
            if d > cfg.get("max_distance_km", 3):
                continue
            # Skip buses driving away: bus heading must roughly point at the stop.
            if v["bearing"] is not None and d > 0.15:
                if angle_diff(v["bearing"], bearing_to(v["lat"], v["lon"], w["lat"], w["lon"])) > 100:
                    continue
            if w.get("heading") is not None and v["bearing"] is not None:
                if angle_diff(v["bearing"], w["heading"]) > w.get("heading_tolerance", 70):
                    continue
            eta = d / speed * 60
            if eta <= cfg.get("minutes_before", 8):
                alerts.append({"watch": w, "vehicle": v, "km": d, "eta": eta})
    return alerts


def load_state(path):
    try:
        with open(path) as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def send_email(alert, to_addr):
    w, v = alert["watch"], alert["vehicle"]
    msg = EmailMessage()
    msg["Subject"] = "Bus %s is about %d min from %s" % (w["line"], max(1, round(alert["eta"])), w.get("stop_name", "your stop"))
    msg["From"] = os.environ.get("EMAIL_FROM") or os.environ["SMTP_USER"]
    msg["To"] = to_addr
    link = "https://bustimes.org/stops/%s" % w["stop_code"] if w.get("stop_code") else ""
    msg.set_content(
        "Route %s%s is %.1f km from %s.\n"
        "Rough arrival: about %d minutes (estimated from distance, not an official prediction).\n"
        "Vehicle: %s\n\n%s\n" % (
            w["line"], (" to " + v["dest"]) if v["dest"] else "", alert["km"],
            w.get("stop_name", "the stop"), max(1, round(alert["eta"])), v["vehicle"] or "unknown",
            ("Live times: " + link) if link else ""))
    host, port = os.environ["SMTP_HOST"], int(os.environ.get("SMTP_PORT", "465"))
    if port == 465:
        s = smtplib.SMTP_SSL(host, port, timeout=30)
    else:
        s = smtplib.SMTP(host, port, timeout=30)
        s.starttls()
    with s:
        s.login(os.environ["SMTP_USER"], os.environ["SMTP_PASS"])
        s.send_message(msg)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="config.json")
    ap.add_argument("--state", default="state.json")
    ap.add_argument("--xml", help="read a saved SIRI-VM file instead of calling the API")
    ap.add_argument("--now", help="pretend it is this local time, e.g. '2026-11-26 08:30'")
    ap.add_argument("--dry-run", action="store_true", help="print instead of emailing")
    a = ap.parse_args()

    cfg = json.load(open(a.config))
    tz = ZoneInfo(cfg.get("timezone", "Europe/London"))
    now = datetime.strptime(a.now, "%Y-%m-%d %H:%M").replace(tzinfo=tz) if a.now else datetime.now(tz)
    now_utc = now.astimezone(timezone.utc)

    if not in_window(now, cfg):
        print("Outside alert windows (%s). Nothing to do." % now.strftime("%a %H:%M"))
        return 0

    if a.xml:
        xml_bytes = open(a.xml, "rb").read()
    else:
        key = os.environ.get("BODS_API_KEY")
        if not key:
            print("BODS_API_KEY is not set", file=sys.stderr)
            return 2
        xml_bytes = fetch_xml(cfg, key)

    vehicles = parse_vehicles(xml_bytes)
    alerts = find_alerts(vehicles, cfg, now_utc)
    state = load_state(a.state)
    today = now.strftime("%Y-%m-%d")
    # keep only today's entries so the file stays small
    state = {k: t for k, t in state.items() if k.startswith(today)}
    sent = 0
    for al in alerts:
        k = "%s|%s|%s" % (today, al["watch"]["line"], al["vehicle"]["vehicle"] or al["vehicle"]["dest"])
        last = state.get(k + "|" + al["watch"].get("stop_code", ""))
        sk = k + "|" + al["watch"].get("stop_code", "")
        if last and (now_utc - datetime.fromisoformat(last)) < timedelta(minutes=30):
            continue
        if a.dry_run:
            print("[dry run] Route %s, vehicle %s: %.1f km, about %d min from %s" % (
                al["watch"]["line"], al["vehicle"]["vehicle"], al["km"], round(al["eta"]), al["watch"].get("stop_name")))
        else:
            send_email(al, os.environ["EMAIL_TO"])
            print("Emailed: route %s, about %d min away" % (al["watch"]["line"], round(al["eta"])))
        state[sk] = now_utc.isoformat()
        sent += 1
    json.dump(state, open(a.state, "w"))
    print("%d vehicles read, %d alerts" % (len(vehicles), sent))
    return 0


if __name__ == "__main__":
    sys.exit(main())
