#!/usr/bin/env python3
"""
Bureau - plateforme perso de travail (serveur local).

Uniquement la bibliotheque standard de Python : aucun pip install, aucun droit admin.
Lancement : double-clic sur lancer.bat (ou `python app.py`).
L'interface s'ouvre dans une fenetre Edge en mode application.
"""
import csv
import io
import hashlib
import json
import unicodedata
import logging
import os
import re
import shutil
import socket
import sqlite3
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
import webbrowser
import xml.etree.ElementTree as ET
import zipfile
from contextlib import contextmanager
from datetime import date, datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

VERSION = "0.18.2"
BASE = Path(__file__).resolve().parent
STATIC = BASE / "static"
CONFIG_FILE = BASE / "config.json"

logging.basicConfig(
    filename=str(BASE / "bureau.log"),
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(message)s",
)
log = logging.getLogger("bureau")


# =========================================================================== config
# Depot GitHub ou sont publiees les nouvelles versions (la version est lue dans app.py, branche main)
DEFAULT_UPDATE_REPO = "Leousse/PRO-DESKTOP"

def load_config():
    cfg = {"port": 8765, "db_path": str(BASE / "data" / "bureau.db"), "open_window": True,
           "backups_keep": 14, "update_repo": DEFAULT_UPDATE_REPO, "github_token": ""}
    if CONFIG_FILE.exists():
        try:
            cfg.update(json.loads(CONFIG_FILE.read_text(encoding="utf-8")))
        except Exception as exc:  # config cassee : on garde les valeurs par defaut
            log.error("config.json invalide : %s", exc)
    return cfg


CFG = load_config()
PORT = int(CFG["port"])
DB_PATH = Path(os.path.expandvars(str(CFG["db_path"]))).expanduser()
BACKUP_DIR = DB_PATH.parent / "backups"
URL = f"http://127.0.0.1:{PORT}/"
# Protection DNS rebinding : on n'accepte que ces en-tetes Host
ALLOWED_HOSTS = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}
SERVER = None
RESTART = False

# =========================================================================== base de donnees
MIG_AGENDA_DEFAULTS = {
    "mig_organizers": "",     # personnes dont les rendez-vous sont des migrations hors siege (nom ou mail, un par ligne)
    "mig_keywords": "migration\nwindows 11\nw11\nwin 11\nwin11",
    "mig_auto_import": "0",
    "mig_siege_path": "",     # classeur des migrations SIEGE (siegev2) : une personne qui y figure n'est pas « hors siege »
    "mig_siege_sheet": "",    # feuille a lire (vide = toutes les feuilles)
}

MAIL_DEFAULTS = {
    "mail_cc": "",            # adresse(s) en copie visible (ta cheffe)
    "mail_attach": "",        # piece(s) jointe(s) du mail de disponibilite, un chemin par ligne
    "my_name": "",
    "tpl_dispo_subject": "Migration Windows 11 : vos disponibilités (semaine {{semaine}})",
    "tpl_dispo_body": ("Bonjour,\n\nDans le cadre de la migration de vos postes vers Windows 11, je dois planifier une intervention "
                       "sur votre poste pendant la semaine {{semaine}}.\n\nPourriez-vous me répondre en m'indiquant vos disponibilités "
                       "sur cette période (de préférence le midi) ?\n\nLes informations à connaître avant la migration sont en pièce jointe.\n\nCordialement,\n{{moi}}"),
    "tpl_rdv_subject": "Migration Windows 11 : {{prenom}} {{nom}} ({{pc}})",
    "tpl_rdv_body": ("Bonjour {{prenom}},\n\nComme convenu, l'intervention de migration de votre poste {{pc}} {{modele_pc}} est planifiée le "
                     "{{date}} à {{heure}}.\n\nMerci de laisser votre poste allumé et connecté au réseau, et d'enregistrer vos documents avant.\n\n"
                     "Cordialement,\n{{moi}}"),
    "rdv_minutes": "60",
    "rdv_location": "",
}

DEFAULT_SETTINGS = {
    "weekly_target": "35",
    "daily_target": "7",
    "schedule": json.dumps([["09:00", "12:30"], ["14:00", "17:30"]]),
    "work_days": json.dumps([1, 2, 3, 4, 5]),  # 1 = lundi ... 7 = dimanche
    "colleagues": "[]",
    "services": "[]",
    "agenda_source": "off",   # off | outlook | ics
    "ics_path": "",
    "obsidian_path": "",
    "task_templates": "[]",
    "modules": json.dumps({k: True for k in ("heures", "taches", "projets", "avancement", "migrations")}),
    "setup_done": "0",
    "short_breaks_min": "10",  # 2 x 5 min de pauses courtes, ajoutees automatiquement
    **MAIL_DEFAULTS,
    **{k: v for k, v in MIG_AGENDA_DEFAULTS.items()},
}

SCHEMA = """
CREATE TABLE IF NOT EXISTS entries(
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    date        TEXT    NOT NULL,
    start_time  TEXT,
    end_time    TEXT,
    pause_min   INTEGER NOT NULL DEFAULT 0,
    type        TEXT    NOT NULL DEFAULT 'travail',
    note        TEXT    NOT NULL DEFAULT '',
    lunch_start TEXT,
    lunch_end   TEXT,
    breaks_min  INTEGER NOT NULL DEFAULT 0,
    portion     TEXT    NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_entries_date ON entries(date);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);

CREATE TABLE IF NOT EXISTS projects(
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    color       TEXT NOT NULL DEFAULT '#7c88ff',
    status      TEXT NOT NULL DEFAULT 'active',
    start_date  TEXT,
    end_date    TEXT,
    counters    TEXT NOT NULL DEFAULT '{}',
    excel       TEXT NOT NULL DEFAULT '{}',
    synced_at   TEXT,
    created_at  TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS project_log(
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id  INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    date        TEXT NOT NULL,
    text        TEXT NOT NULL,
    created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_log_project ON project_log(project_id);
CREATE TABLE IF NOT EXISTS migs(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    firstname TEXT NOT NULL DEFAULT '', lastname TEXT NOT NULL DEFAULT '', mail TEXT NOT NULL DEFAULT '',
    uid TEXT NOT NULL DEFAULT '', pc TEXT NOT NULL DEFAULT '', pc_model TEXT NOT NULL DEFAULT '',
    compat TEXT NOT NULL DEFAULT '', trend TEXT NOT NULL DEFAULT '',
    contact TEXT NOT NULL DEFAULT '', relance TEXT NOT NULL DEFAULT '',
    interv_date TEXT, interv_time TEXT, technician TEXT NOT NULL DEFAULT '',
    backup TEXT NOT NULL DEFAULT '', backup_manual TEXT NOT NULL DEFAULT '',
    w11 TEXT NOT NULL DEFAULT '', ou_w11 TEXT NOT NULL DEFAULT '', license TEXT NOT NULL DEFAULT '',
    m365_attrs TEXT NOT NULL DEFAULT '', m365 TEXT NOT NULL DEFAULT '', teams TEXT NOT NULL DEFAULT '',
    intune TEXT NOT NULL DEFAULT '', exchange TEXT NOT NULL DEFAULT '',
    service TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT '', src_key TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS mig_seen(key TEXT PRIMARY KEY, status TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS notes(
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    text        TEXT NOT NULL,
    done        INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks(
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status      TEXT NOT NULL DEFAULT 'todo',
    priority    TEXT NOT NULL DEFAULT 'normal',
    due_date    TEXT,
    project_id  INTEGER REFERENCES projects(id) ON DELETE SET NULL,
    tags        TEXT NOT NULL DEFAULT '[]',
    checklist   TEXT NOT NULL DEFAULT '[]',
    waiting_for TEXT NOT NULL DEFAULT '',
    assignee    TEXT NOT NULL DEFAULT '',
    repeat      TEXT NOT NULL DEFAULT '',
    with_people TEXT NOT NULL DEFAULT '[]',
    due_time    TEXT,
    follow_up   TEXT,
    position    REAL NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL,
    done_at     TEXT
);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
"""

TYPES = {
    "travail": "Travail",
    "teletravail": "Télétravail",
    "ecole": "École",
    "conge": "CP",
    "ferie": "Férié",
    "recup": "Récup",
    "rtt": "RTT",
    "formation": "Formation",
    "maladie": "Maladie",
    "deplacement": "Déplacement",
}
# Types qui, sans horaires, comptent comme une journee complete (objectif journalier)
CREDITED = {"ecole", "conge", "ferie", "rtt", "formation", "maladie"}
TASK_STATUSES = ("todo", "doing", "waiting", "done")
MODULES = ("heures", "taches", "projets", "avancement", "migrations")
PRIORITIES = ("low", "normal", "high", "urgent")
REPEATS = ("", "weekdays", "weekly", "biweekly", "monthly")
PROJECT_STATUSES = ("active", "paused", "done")
COUNTER_KEYS = ("total", "sans_rdv", "rdv", "migres")
TIME_RE = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
COLOR_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
CELL_RE = re.compile(r"^[A-Z]{1,3}[1-9]\d{0,6}$")
DB_LOCK = threading.RLock()


class ApiError(Exception):
    def __init__(self, code, msg):
        super().__init__(msg)
        self.code, self.msg = code, msg


def now_iso():
    return datetime.now().replace(microsecond=0).isoformat()


@contextmanager
def tx():
    """Connexion + transaction, serialisee (une seule personne, SQLite suffit largement)."""
    with DB_LOCK:
        con = sqlite3.connect(DB_PATH, timeout=10)
        con.row_factory = sqlite3.Row
        con.execute("PRAGMA foreign_keys = ON")
        try:
            yield con
            con.commit()
        except Exception:
            con.rollback()
            raise
        finally:
            con.close()


def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with tx() as con:
        con.executescript(SCHEMA)
        have_e = [r[1] for r in con.execute("PRAGMA table_info(entries)")]
        for col, ddl in (("lunch_start", "TEXT"), ("lunch_end", "TEXT"),           # v0.8 : pause midi par horaires
                         ("breaks_min", "INTEGER NOT NULL DEFAULT 0"),             # v0.8 : pauses courtes
                         ("portion", "TEXT NOT NULL DEFAULT ''")):                 # v0.8 : demi-journee ('am'/'pm')
            if col not in have_e:
                con.execute(f"ALTER TABLE entries ADD COLUMN {col} {ddl}")
        have = [r[1] for r in con.execute("PRAGMA table_info(tasks)")]
        for col, ddl in (("assignee", "TEXT NOT NULL DEFAULT ''"),          # v0.6 : assignee
                         ("with_people", "TEXT NOT NULL DEFAULT '[]'"),      # v0.7 : « avec »
                         ("due_time", "TEXT"),                               # v0.7 : heure facultative
                         ("repeat", "TEXT NOT NULL DEFAULT ''")):            # v0.8 : recurrence
            if col not in have:
                con.execute(f"ALTER TABLE tasks ADD COLUMN {col} {ddl}")
        if "services" not in have:
            con.execute("ALTER TABLE tasks ADD COLUMN services TEXT NOT NULL DEFAULT '[]'")        # v0.10 : services de la DSI
        if "fields" not in have:
            con.execute("ALTER TABLE tasks ADD COLUMN fields TEXT NOT NULL DEFAULT '[]'")          # v0.12 : champs de ticket
        if "service" not in [r[1] for r in con.execute("PRAGMA table_info(migs)")]:
            con.execute("ALTER TABLE migs ADD COLUMN service TEXT NOT NULL DEFAULT ''")           # v0.14 : service de la personne
        if "source" not in [r[1] for r in con.execute("PRAGMA table_info(migs)")]:
            con.execute("ALTER TABLE migs ADD COLUMN source TEXT NOT NULL DEFAULT ''")              # v0.15 : ligne venue de l'agenda
            con.execute("ALTER TABLE migs ADD COLUMN src_key TEXT NOT NULL DEFAULT ''")
        if "services" not in [r[1] for r in con.execute("PRAGMA table_info(projects)")]:
            con.execute("ALTER TABLE projects ADD COLUMN services TEXT NOT NULL DEFAULT '[]'")
        first_start = con.execute("SELECT 1 FROM settings WHERE key = 'setup_done'").fetchone() is None
        for k, v in DEFAULT_SETTINGS.items():
            con.execute("INSERT OR IGNORE INTO settings(key, value) VALUES(?, ?)", (k, v))
        if first_start and any(con.execute(f"SELECT 1 FROM {t} LIMIT 1").fetchone() for t in ("entries", "tasks", "projects")):
            con.execute("UPDATE settings SET value = '1' WHERE key = 'setup_done'")  # base existante : pas d'assistant


def get_setting(con, key):
    row = con.execute("SELECT value FROM settings WHERE key = ?", (key,)).fetchone()
    return row[0] if row else None


def set_setting(con, key, value):
    if value is None:
        con.execute("DELETE FROM settings WHERE key = ?", (key,))
    else:
        con.execute(
            "INSERT INTO settings(key, value) VALUES(?, ?) "
            "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (key, str(value)),
        )


def public_settings(con):
    return {
        "weekly_target": float(get_setting(con, "weekly_target")),
        "daily_target": float(get_setting(con, "daily_target")),
        "schedule": json.loads(get_setting(con, "schedule")),
        "work_days": json.loads(get_setting(con, "work_days")),
        "rdv_path": get_setting(con, "rdv_path") or "",
        "rdv_sheet": get_setting(con, "rdv_sheet") or "",
        "colleagues": json.loads(get_setting(con, "colleagues") or "[]"),
        "services": json.loads(get_setting(con, "services") or "[]"),
        "agenda_source": get_setting(con, "agenda_source") or "off",
        "ics_path": get_setting(con, "ics_path") or "",
        "obsidian_path": get_setting(con, "obsidian_path") or "",
        "task_templates": json.loads(get_setting(con, "task_templates") or "[]"),
        "modules": {**{k: True for k in MODULES}, **json.loads(get_setting(con, "modules") or "{}")},
        "setup_done": get_setting(con, "setup_done") == "1",
        "short_breaks_min": int(float(get_setting(con, "short_breaks_min") or 10)),
        **{k: (get_setting(con, k) if get_setting(con, k) is not None else v) for k, v in MAIL_DEFAULTS.items() if k != "rdv_minutes"},
        "rdv_minutes": int(float(get_setting(con, "rdv_minutes") or 60)),
        "mig_organizers": get_setting(con, "mig_organizers") or "",
        "mig_keywords": get_setting(con, "mig_keywords") if get_setting(con, "mig_keywords") is not None else MIG_AGENDA_DEFAULTS["mig_keywords"],
        "mig_auto_import": get_setting(con, "mig_auto_import") == "1",
        "mig_siege_path": get_setting(con, "mig_siege_path") or "",
        "mig_siege_sheet": get_setting(con, "mig_siege_sheet") or "",
    }


# =========================================================================== sauvegardes
def backup_db(force=False):
    """Copie coherente de la base (API backup de SQLite), une par jour, rotation."""
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    stamp = date.today().isoformat() if not force else datetime.now().strftime("%Y-%m-%d_%H%M%S")
    target = BACKUP_DIR / f"bureau-{stamp}.db"
    if target.exists():
        return None
    with DB_LOCK:
        src = sqlite3.connect(DB_PATH)
        dst = sqlite3.connect(target)
        try:
            src.backup(dst)
        finally:
            dst.close()
            src.close()
    keep = max(1, int(CFG.get("backups_keep", 14)))
    for old in sorted(BACKUP_DIR.glob("bureau-*.db"))[:-keep]:
        try:
            old.unlink()
        except OSError:
            pass
    log.info("Sauvegarde : %s", target)
    return target


def backup_loop():
    while True:
        try:
            backup_db()
        except Exception:
            log.exception("Sauvegarde automatique en échec")
        time.sleep(3600)


# =========================================================================== validation
def parse_date(value, field="date"):
    try:
        return date.fromisoformat(str(value)).isoformat()
    except ValueError:
        raise ApiError(400, f"{field} invalide (format AAAA-MM-JJ)")


def opt_date(value, field):
    return parse_date(value, field) if value not in (None, "") else None


def to_id(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        raise ApiError(400, "Identifiant invalide")


def text(value, limit):
    return str(value or "").strip()[:limit]


def range_params(frm, to):
    today = date.today()
    frm = parse_date(frm, "from") if frm else today.replace(day=1).isoformat()
    to = parse_date(to, "to") if to else today.isoformat()
    if frm > to:
        raise ApiError(400, "La date de début doit précéder la date de fin")
    return frm, to


# --------------------------------------------------------------------------- heures
def row_to_entry(r):
    return {"id": r["id"], "date": r["date"], "start": r["start_time"], "end": r["end_time"],
            "pause_min": r["pause_min"], "type": r["type"], "note": r["note"],
            "lunch_start": r["lunch_start"], "lunch_end": r["lunch_end"],
            "breaks_min": r["breaks_min"], "portion": r["portion"]}


def to_min(t):
    h, m = t.split(":")
    return int(h) * 60 + int(m)


def entry_minutes(e, daily_target):
    full = daily_target * 60
    if e.get("portion") in ("am", "pm"):
        full /= 2  # demi-journee
    if e["type"] == "ecole":
        return round(full)  # l'ecole compte toujours l'objectif : jamais d'heures supp
    if not e["start"]:
        return round(full) if e["type"] in CREDITED else 0
    if not e["end"]:
        return 0
    d = to_min(e["end"]) - to_min(e["start"])
    if d < 0:  # passage de minuit
        d += 1440
    return max(0, d - e["pause_min"])


def clean_entry(d):
    if not isinstance(d, dict):
        raise ApiError(400, "Objet JSON attendu")
    day = parse_date(d.get("date", ""))
    start = d.get("start") or None
    end = d.get("end") or None
    for t in (start, end):
        if t is not None and not TIME_RE.match(str(t)):
            raise ApiError(400, "Heure invalide (format HH:MM)")
    if end and not start:
        raise ApiError(400, "Heure de fin sans heure de début")
    typ = d.get("type", "travail")
    if typ not in TYPES:
        raise ApiError(400, "Type inconnu")
    try:
        pause = int(d.get("pause_min") or 0)
    except (TypeError, ValueError):
        raise ApiError(400, "Pause invalide")
    if not 0 <= pause <= 1440:
        raise ApiError(400, "Pause hors limites")
    lunch_start = d.get("lunch_start") or None
    lunch_end = d.get("lunch_end") or None
    try:
        breaks = int(d.get("breaks_min") or 0)
    except (TypeError, ValueError):
        raise ApiError(400, "Pauses courtes invalides")
    if not 0 <= breaks <= 600:
        raise ApiError(400, "Pauses courtes hors limites")
    if "lunch_start" in d or "breaks_min" in d:  # nouveau format : pause = midi + pauses courtes
        for t in (lunch_start, lunch_end):
            if t is not None and not TIME_RE.match(str(t)):
                raise ApiError(400, "Heure de pause invalide (format HH:MM)")
        if bool(lunch_start) != bool(lunch_end):
            raise ApiError(400, "Indique le début et la fin de la pause du midi")
        lunch = 0
        if lunch_start:
            lunch = to_min(lunch_end) - to_min(lunch_start)
            if lunch <= 0:
                raise ApiError(400, "La fin de la pause du midi doit suivre son début")
        pause = min(1440, lunch + breaks)
    else:
        lunch_start = lunch_end = None
        breaks = 0
    portion = d.get("portion") or ""
    if portion not in ("", "am", "pm"):
        raise ApiError(400, "Portion de journée inconnue")
    return day, start, end, pause, typ, text(d.get("note"), 2000), lunch_start, lunch_end, breaks, portion


def clean_settings(body):
    out = {}
    if "weekly_target" in body:
        v = float(body["weekly_target"])
        if not 0 < v <= 80:
            raise ApiError(400, "Objectif hebdo entre 0 et 80 h")
        out["weekly_target"] = v
    if "daily_target" in body:
        v = float(body["daily_target"])
        if not 0 < v <= 24:
            raise ApiError(400, "Objectif journalier entre 0 et 24 h")
        out["daily_target"] = v
    if "schedule" in body:
        sch = body["schedule"]
        if not isinstance(sch, list) or len(sch) > 4:
            raise ApiError(400, "Journée type invalide")
        for rng in sch:
            if (not isinstance(rng, list) or len(rng) != 2
                    or not all(isinstance(t, str) and TIME_RE.match(t) for t in rng)
                    or rng[0] >= rng[1]):
                raise ApiError(400, "Plage horaire invalide dans la journée type")
        out["schedule"] = json.dumps(sch)
    for key in ("rdv_path", "rdv_sheet"):
        if key in body:
            out[key] = text(body[key], 500).strip('"')
    if "task_templates" in body:
        tpls = body["task_templates"]
        if not isinstance(tpls, list) or len(tpls) > 50:
            raise ApiError(400, "50 modèles maximum")
        clean = []
        for i, tp in enumerate(tpls):
            if not isinstance(tp, dict) or not text(tp.get("name"), 80).strip():
                raise ApiError(400, "Modèle invalide")
            prio = tp.get("priority", "normal")
            clean.append({
                "id": text(tp.get("id"), 40) or f"tpl-{i}",
                "name": text(tp.get("name"), 80).strip(),
                "title": text(tp.get("title"), 300),
                "description": text(tp.get("description"), 10000),
                "priority": prio if prio in PRIORITIES else "normal",
                "tags": [text(x, 40) for x in (tp.get("tags") or [])[:12] if text(x, 40)],
                "checklist": [text(x, 300) for x in (tp.get("checklist") or [])[:100] if text(x, 300)],
                "fields": clean_fields(tp.get("fields") or []),
            })
        out["task_templates"] = json.dumps(clean, ensure_ascii=False)
    if "modules" in body:
        mods = body["modules"] if isinstance(body["modules"], dict) else {}
        out["modules"] = json.dumps({k: bool(mods.get(k, True)) for k in MODULES})
    if "setup_done" in body:
        out["setup_done"] = "1" if body["setup_done"] else "0"
    if "short_breaks_min" in body:
        v = int(float(body["short_breaks_min"]))
        if not 0 <= v <= 120:
            raise ApiError(400, "Pauses courtes entre 0 et 120 min")
        out["short_breaks_min"] = v
    if "colleagues" in body:
        names = []
        for n in body["colleagues"] if isinstance(body["colleagues"], list) else []:
            n = text(n, 80).strip()
            if n and n.lower() not in [x.lower() for x in names]:
                names.append(n)
        if len(names) > 80:
            raise ApiError(400, "80 collègues maximum")
        out["colleagues"] = json.dumps(names, ensure_ascii=False)
    if "agenda_source" in body:
        if body["agenda_source"] not in ("off", "outlook", "ics"):
            raise ApiError(400, "Source d'agenda inconnue")
        out["agenda_source"] = body["agenda_source"]
    if "ics_path" in body:
        out["ics_path"] = text(body["ics_path"], 500).strip().strip('"')
    if "obsidian_path" in body:
        out["obsidian_path"] = text(body["obsidian_path"], 500).strip().strip('"')
    if "services" in body:
        out["services"] = json.dumps(clean_services(body["services"]), ensure_ascii=False)
    if "mail_cc" in body:
        out["mail_cc"] = "; ".join(clean_mail_list(body["mail_cc"], "Adresse en copie"))
    if "mail_attach" in body:
        lines = [x.strip().strip('"') for x in text(body["mail_attach"], 3000).splitlines()]
        out["mail_attach"] = "\n".join(x for x in lines if x)[:3000]
    for key, n in (("my_name", 80), ("tpl_dispo_subject", 300), ("tpl_dispo_body", 8000), ("tpl_rdv_subject", 300),
                   ("tpl_rdv_body", 8000), ("rdv_location", 200)):
        if key in body:
            out[key] = text(body[key], n)
    if "mig_organizers" in body:
        out["mig_organizers"] = "\n".join(x.strip() for x in text(body["mig_organizers"], 3000).splitlines() if x.strip())[:3000]
    if "mig_keywords" in body:
        kws = [re.sub(r"[^\w .'-]", "", x).strip() for x in text(body["mig_keywords"], 1000).splitlines()]
        out["mig_keywords"] = "\n".join(x for x in kws if x)[:1000]
    if "mig_siege_path" in body:
        out["mig_siege_path"] = text(body["mig_siege_path"], 500).strip().strip('"')
    if "mig_siege_sheet" in body:
        out["mig_siege_sheet"] = text(body["mig_siege_sheet"], 120).strip()
    if "mig_auto_import" in body:
        out["mig_auto_import"] = "1" if body["mig_auto_import"] in (True, "1", 1, "true") else "0"
    if "rdv_minutes" in body:
        v = int(float(body["rdv_minutes"]))
        if not 5 <= v <= 480:
            raise ApiError(400, "Durée du rendez-vous entre 5 et 480 min")
        out["rdv_minutes"] = v
    if "work_days" in body:
        wd = body["work_days"]
        if not isinstance(wd, list) or not all(isinstance(x, int) and 1 <= x <= 7 for x in wd):
            raise ApiError(400, "Jours travaillés invalides")
        out["work_days"] = json.dumps(sorted(set(wd)))
    return out


# --------------------------------------------------------------------------- taches
def clean_services(raw):
    """Services de la DSI : [{name, color, members:[noms]}]."""
    if not isinstance(raw, list) or len(raw) > 30:
        raise ApiError(400, "30 services maximum")
    out, seen = [], set()
    for sv in raw:
        if not isinstance(sv, dict):
            continue
        name = text(sv.get("name"), 60).strip()
        if not name or name.lower() in seen:
            continue
        seen.add(name.lower())
        color = sv.get("color") or "#7c88ff"
        if not COLOR_RE.match(color):
            color = "#7c88ff"
        members = []
        for m in sv.get("members") or []:
            m = text(m, 80).strip()
            if m and m.lower() not in [x.lower() for x in members]:
                members.append(m)
        out.append({"name": name, "color": color, "members": members[:80]})
    return out


def clean_service_names(raw):
    if not isinstance(raw, list) or len(raw) > 30:
        raise ApiError(400, "Liste de services invalide")
    out = []
    for n in raw:
        n = text(n, 60).strip()
        if n and n.lower() not in [x.lower() for x in out]:
            out.append(n)
    return out


def clean_fields(raw):
    """Champs d'un ticket : [{label, value}] (ex. CPU, RAM, IP...)."""
    if not isinstance(raw, list) or len(raw) > 40:
        raise ApiError(400, "40 champs maximum")
    out = []
    for f in raw:
        if not isinstance(f, dict):
            continue
        label = text(f.get("label"), 60).strip()
        if label:
            out.append({"label": label, "value": text(f.get("value"), 500).strip()})
    return out


def row_to_task(r):
    return {
        "id": r["id"], "title": r["title"], "description": r["description"],
        "status": r["status"], "priority": r["priority"], "due_date": r["due_date"],
        "project_id": r["project_id"], "tags": json.loads(r["tags"]),
        "checklist": json.loads(r["checklist"]), "waiting_for": r["waiting_for"],
        "assignee": r["assignee"], "repeat": r["repeat"], "with_people": json.loads(r["with_people"]), "services": json.loads(r["services"]), "fields": json.loads(r["fields"]), "due_time": r["due_time"],
        "follow_up": r["follow_up"], "position": r["position"],
        "created_at": r["created_at"], "done_at": r["done_at"],
    }


def clean_task(con, d):
    if not isinstance(d, dict):
        raise ApiError(400, "Objet JSON attendu")
    title = text(d.get("title"), 300)
    if not title:
        raise ApiError(400, "Le titre est obligatoire")
    status = d.get("status", "todo")
    if status not in TASK_STATUSES:
        raise ApiError(400, "Statut inconnu")
    prio = d.get("priority", "normal")
    if prio not in PRIORITIES:
        raise ApiError(400, "Priorité inconnue")
    pid = d.get("project_id")
    if pid in (None, ""):
        pid = None
    else:
        pid = to_id(pid)
        if not con.execute("SELECT 1 FROM projects WHERE id = ?", (pid,)).fetchone():
            raise ApiError(400, "Projet introuvable")
    tags = d.get("tags") or []
    if isinstance(tags, str):
        tags = tags.split(",")
    if not isinstance(tags, list):
        raise ApiError(400, "Étiquettes invalides")
    tags = list(dict.fromkeys(text(t, 40) for t in tags if text(t, 40)))[:12]
    checklist = d.get("checklist") or []
    if not isinstance(checklist, list) or len(checklist) > 100:
        raise ApiError(400, "Checklist invalide")
    checklist = [{"text": text(i.get("text"), 300), "done": bool(i.get("done"))}
                 for i in checklist if isinstance(i, dict) and text(i.get("text"), 300)]
    try:
        position = float(d.get("position") or 0)
    except (TypeError, ValueError):
        raise ApiError(400, "Position invalide")
    assignee = text(d.get("assignee"), 80).strip()
    repeat = d.get("repeat") or ""
    if repeat not in REPEATS:
        raise ApiError(400, "Récurrence inconnue")
    people = d.get("with_people") or []
    if not isinstance(people, list) or len(people) > 20:
        raise ApiError(400, "Liste « avec » invalide")
    with_people = []
    for n in people:
        n = text(n, 80).strip()
        if n and n.lower() != assignee.lower() and n.lower() not in [x.lower() for x in with_people]:
            with_people.append(n)
    services = clean_service_names(d.get("services") or [])
    fields = clean_fields(d.get("fields") or [])
    due_date = opt_date(d.get("due_date"), "Échéance")
    due_time = d.get("due_time") or None
    if due_time is not None and not (isinstance(due_time, str) and TIME_RE.match(due_time)):
        raise ApiError(400, "Heure invalide (HH:MM)")
    if not due_date:
        due_time = None
    return {
        "title": title, "description": text(d.get("description"), 10000),
        "status": status, "priority": prio,
        "due_date": due_date, "due_time": due_time,
        "project_id": pid,
        "tags": json.dumps(tags, ensure_ascii=False),
        "checklist": json.dumps(checklist, ensure_ascii=False),
        "waiting_for": text(d.get("waiting_for"), 200),
        "assignee": assignee,
        "repeat": repeat,
        "with_people": json.dumps(with_people, ensure_ascii=False),
        "services": json.dumps(services, ensure_ascii=False),
        "fields": json.dumps(fields, ensure_ascii=False),
        "follow_up": opt_date(d.get("follow_up"), "Date de relance"),
        "position": position,
    }


TASK_COLS = ("title", "description", "status", "priority", "due_date", "project_id",
             "tags", "checklist", "waiting_for", "assignee", "repeat", "with_people", "services", "fields", "due_time", "follow_up", "position")


def next_due(base, repeat, work_days):
    """Prochaine echeance (>= aujourd'hui) d'une tache recurrente a partir de `base` (date ISO)."""
    d = date.fromisoformat(base)
    today = date.today()

    def step(x):
        if repeat == "weekdays":
            x += timedelta(days=1)
            for _ in range(7):
                if x.isoweekday() in work_days:
                    break
                x += timedelta(days=1)
            return x
        if repeat == "weekly":
            return x + timedelta(days=7)
        if repeat == "biweekly":
            return x + timedelta(days=14)
        y, m = (x.year + 1, 1) if x.month == 12 else (x.year, x.month + 1)  # monthly
        last = (date(y + (m == 12), m % 12 + 1, 1) - timedelta(days=1)).day
        return date(y, m, min(x.day, last))

    d = step(d)
    for _ in range(500):
        if d >= today:
            break
        d = step(d)
    return d.isoformat()


def make_next_occurrence(con, t):
    """Cree la prochaine occurrence (a faire) d'une tache recurrente qu'on vient de terminer."""
    wd = json.loads(get_setting(con, "work_days") or "[1,2,3,4,5]")
    base = t["due_date"] or date.today().isoformat()
    mx = con.execute("SELECT MAX(position) FROM tasks WHERE status = 'todo'").fetchone()[0]
    checklist = [{"text": c["text"], "done": False} for c in json.loads(t["checklist"])]
    con.execute(
        "INSERT INTO tasks(title, description, status, priority, due_date, due_time, project_id, tags, checklist, "
        "waiting_for, assignee, with_people, services, fields, repeat, follow_up, position, created_at) "
        "VALUES(?, ?, 'todo', ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, NULL, ?, ?)",
        (t["title"], t["description"], t["priority"], next_due(base, t["repeat"], wd), t["due_time"], t["project_id"],
         t["tags"], json.dumps(checklist, ensure_ascii=False), t["assignee"], t["with_people"], t["services"], t["fields"], t["repeat"],
         (mx or 0) + 1, now_iso()))


def get_task(con, tid):
    r = con.execute("SELECT * FROM tasks WHERE id = ?", (tid,)).fetchone()
    if not r:
        raise ApiError(404, "Tâche introuvable")
    return row_to_task(r)


# --------------------------------------------------------------------------- projets
def project_stats(con):
    stats = {}
    today = date.today().isoformat()
    for r in con.execute(
            "SELECT project_id, COUNT(*) total, "
            "SUM(status = 'done') done, SUM(status = 'waiting') waiting, "
            "SUM(status != 'done' AND due_date IS NOT NULL AND due_date < ?) overdue "
            "FROM tasks WHERE project_id IS NOT NULL GROUP BY project_id", (today,)):
        stats[r["project_id"]] = {"total": r["total"], "done": r["done"] or 0,
                                  "waiting": r["waiting"] or 0, "overdue": r["overdue"] or 0}
    return stats


def project_avancement_source(excel, glob=("", "")):
    """(chemin, feuille) du suivi d'avancement d'un projet, ou None s'il n'a pas de fichier relie."""
    path = (excel or {}).get("path") or ""
    if not path:
        return None
    gp, gs = glob
    sheet = excel.get("rdv_sheet") or (gs if gp and gp.lower() == path.lower() else "") or excel.get("sheet") or ""
    return (path, sheet) if sheet else None


def global_rdv(con):
    return (get_setting(con, "rdv_path") or "", get_setting(con, "rdv_sheet") or "")


def avancement_source(con, pid=None):
    """Fichier a lire pour un projet donne ; sans projet : celui de l'accueil (projet relie, sinon ancien reglage)."""
    glob = global_rdv(con)
    if pid is not None:
        r = con.execute("SELECT excel FROM projects WHERE id = ?", (pid,)).fetchone()
        return project_avancement_source(json.loads(r["excel"]), glob) if r else None
    rows = con.execute("SELECT excel FROM projects ORDER BY status = 'done', id").fetchall()
    srcs = [project_avancement_source(json.loads(r["excel"]), glob) for r in rows]
    srcs = [s for s in srcs if s]
    for s in srcs:  # d'abord le projet deja relie au fichier du calendrier de l'ancien reglage
        if glob[0] and s[0].lower() == glob[0].lower():
            return s
    if glob[0] and glob[1]:
        return glob
    return srcs[0] if srcs else None


def row_to_project(r, stats=None, glob=("", "")):
    return {
        "avancement": project_avancement_source(json.loads(r["excel"]), glob) is not None,
        "id": r["id"], "name": r["name"], "description": r["description"],
        "color": r["color"], "status": r["status"],
        "start_date": r["start_date"], "end_date": r["end_date"],
        "counters": json.loads(r["counters"]), "excel": json.loads(r["excel"]),
        "services": json.loads(r["services"]),
        "synced_at": r["synced_at"], "created_at": r["created_at"],
        "tasks": (stats or {}).get(r["id"], {"total": 0, "done": 0, "waiting": 0, "overdue": 0}),
    }


def get_project(con, pid):
    r = con.execute("SELECT * FROM projects WHERE id = ?", (pid,)).fetchone()
    if not r:
        raise ApiError(404, "Projet introuvable")
    return row_to_project(r, project_stats(con), global_rdv(con))


def clean_project(d):
    if not isinstance(d, dict):
        raise ApiError(400, "Objet JSON attendu")
    name = text(d.get("name"), 120)
    if not name:
        raise ApiError(400, "Le nom du projet est obligatoire")
    color = d.get("color") or "#7c88ff"
    if not COLOR_RE.match(color):
        raise ApiError(400, "Couleur invalide")
    status = d.get("status", "active")
    if status not in PROJECT_STATUSES:
        raise ApiError(400, "Statut de projet inconnu")
    counters_in = d.get("counters") or {}
    counters = {}
    for k in COUNTER_KEYS:
        v = counters_in.get(k)
        if v in (None, ""):
            continue
        try:
            v = int(v)
        except (TypeError, ValueError):
            raise ApiError(400, "Les compteurs doivent être des nombres entiers")
        if not 0 <= v <= 1_000_000:
            raise ApiError(400, "Compteur hors limites")
        counters[k] = v
    ex = d.get("excel") or {}
    cells = {}
    for k in COUNTER_KEYS:
        ref = str((ex.get("cells") or {}).get(k) or "").strip().upper().replace("$", "")
        if ref and not CELL_RE.match(ref):
            raise ApiError(400, f"Référence de cellule invalide : {ref} (ex. B4)")
        if ref:
            cells[k] = ref
    excel = {"path": text(ex.get("path"), 500).strip('"'), "sheet": text(ex.get("sheet"), 100),
             "rdv_sheet": text(ex.get("rdv_sheet"), 100), "cells": cells}
    return {
        "name": name, "description": text(d.get("description"), 5000), "color": color,
        "status": status,
        "start_date": opt_date(d.get("start_date"), "Date de début"),
        "end_date": opt_date(d.get("end_date"), "Date de fin"),
        "counters": json.dumps(counters), "excel": json.dumps(excel, ensure_ascii=False),
        "services": json.dumps(clean_service_names(d.get("services") or []), ensure_ascii=False),
    }


# --------------------------------------------------------------------------- migrations hors siege
MIG_STATES = ("", "A FAIRE", "EN COURS", "OK", "NON", "N/A", "PREVU")
MIG_TEXT = {"firstname": 80, "lastname": 80, "mail": 200, "uid": 60, "pc": 80, "pc_model": 120, "technician": 80,
            "ou_w11": 200, "license": 120, "m365_attrs": 300, "service": 80, "note": 3000}
MIG_STATE_COLS = ("compat", "trend", "contact", "relance", "backup", "backup_manual", "w11", "m365", "teams", "intune", "exchange")
MIG_COLS = tuple(MIG_TEXT) + MIG_STATE_COLS + ("interv_date", "interv_time")


def clean_mig(d):
    out = {k: text(d.get(k), n) for k, n in MIG_TEXT.items()}
    for k in MIG_STATE_COLS:
        v = text(d.get(k), 20).upper()
        if v not in MIG_STATES:
            raise ApiError(400, f"État invalide : {v}")
        out[k] = v
    out["interv_date"] = opt_date(d.get("interv_date"), "Date d'intervention")
    t = d.get("interv_time") or None
    if t is not None and not (isinstance(t, str) and TIME_RE.match(t)):
        raise ApiError(400, "Heure invalide")
    out["interv_time"] = t if out["interv_date"] else None
    if not (out["firstname"] or out["lastname"] or out["pc"]):
        raise ApiError(400, "Indique au moins un nom, un prénom ou un PC")
    return out


def row_to_mig(r):
    return {**{k: r[k] for k in ("id", "created_at") + MIG_COLS}, "source": r["source"]}



# --------------------------------------------------------------------------- mails et rendez-vous (brouillons Outlook)
MAIL_RE = re.compile(r"^[^@\s;,<>\"]+@[^@\s;,<>\"]+\.[^@\s;,<>\"]+$")


def clean_mail_list(raw, label):
    items = raw if isinstance(raw, list) else re.split(r"[;,\s]+", text(raw, 2000))
    out = []
    for a in items:
        a = text(a, 200).strip()
        if not a:
            continue
        if not MAIL_RE.match(a):
            raise ApiError(400, f"{label} invalide : {a}")
        if a.lower() not in [x.lower() for x in out]:
            out.append(a)
    return out


_PS_MAIL = r"""
$ErrorActionPreference = 'Stop'
$d = Get-Content -Raw -Encoding UTF8 -LiteralPath $env:BUREAU_JOB_FILE | ConvertFrom-Json
try { $ol = New-Object -ComObject Outlook.Application } catch { [Console]::Error.WriteLine('COM : Outlook classique introuvable'); exit 3 }
if ($d.kind -eq 'mail') {
  $m = $ol.CreateItem(0)
  if ($d.to) { $m.To = (@($d.to) -join ';') }
  if ($d.cc) { $m.CC = (@($d.cc) -join ';') }
  if ($d.bcc) { $m.BCC = (@($d.bcc) -join ';') }
  $m.Subject = [string]$d.subject
  $m.Body = [string]$d.body
  foreach ($a in @($d.attach)) { if ($a) { [void]$m.Attachments.Add([string]$a) } }
} else {
  $m = $ol.CreateItem(1)
  $m.MeetingStatus = 1
  $m.Subject = [string]$d.subject
  $m.Body = [string]$d.body
  $m.Location = [string]$d.location
  $m.Start = [datetime]::ParseExact([string]$d.start, 'yyyy-MM-dd HH:mm', [Globalization.CultureInfo]::InvariantCulture)
  $m.Duration = [int]$d.minutes
  foreach ($r in @($d.to)) { if ($r) { $x = $m.Recipients.Add([string]$r); $x.Type = 1 } }
  [void]$m.Recipients.ResolveAll()
}
$m.Save()
$m.Display()
Write-Output 'ok'
"""


def _outlook_job(job):
    """Cree le brouillon / l'invitation dans Outlook classique (jamais envoye). Leve ApiError(code 'nocom') si indisponible."""
    if os.name != "nt":
        raise LookupError("Outlook classique : Windows uniquement")
    MAIL_DIR = DB_PATH.parent / "mails"
    MAIL_DIR.mkdir(parents=True, exist_ok=True)
    f = MAIL_DIR / f"_job-{os.getpid()}-{int(time.time() * 1000)}.json"
    f.write_text(json.dumps(job, ensure_ascii=False), encoding="utf-8")
    enc = __import__("base64").b64encode(_PS_MAIL.encode("utf-16-le")).decode()
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", enc],
                           capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60,
                           env={**os.environ, "BUREAU_JOB_FILE": str(f)},
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    except (OSError, subprocess.SubprocessError) as e:
        raise LookupError(str(e))
    finally:
        try:
            f.unlink()
        except OSError:
            pass
    if r.returncode != 0:
        raise LookupError((r.stderr or "erreur inconnue").strip().splitlines()[0][:200] if (r.stderr or "").strip() else "erreur inconnue")


def _write_eml(job, attach):
    from email.message import EmailMessage
    import mimetypes
    msg = EmailMessage()
    if job["to"]:
        msg["To"] = ", ".join(job["to"])
    if job["cc"]:
        msg["Cc"] = ", ".join(job["cc"])
    if job["bcc"]:
        msg["Bcc"] = ", ".join(job["bcc"])
    msg["Subject"] = job["subject"]
    msg["X-Unsent"] = "1"
    msg.set_content(job["body"])
    for a in attach:
        ctype = mimetypes.guess_type(a)[0] or "application/octet-stream"
        main, sub_ = ctype.split("/", 1)
        msg.add_attachment(Path(a).read_bytes(), maintype=main, subtype=sub_, filename=Path(a).name)
    d = DB_PATH.parent / "mails"
    d.mkdir(parents=True, exist_ok=True)
    path = d / f"brouillon-{datetime.now():%Y%m%d-%H%M%S-%f}.eml"
    path.write_bytes(bytes(msg))
    return path


def _ics_escape(v):
    return v.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\r", "").replace("\n", "\\n")


def _write_ics(job):
    start = datetime.strptime(job["start"], "%Y-%m-%d %H:%M")
    end = start + timedelta(minutes=job["minutes"])
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Bureau//FR", "METHOD:REQUEST", "BEGIN:VEVENT",
             f"UID:bureau-{int(time.time() * 1000)}@local", f"DTSTAMP:{time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())}",
             f"DTSTART:{start:%Y%m%dT%H%M%S}", f"DTEND:{end:%Y%m%dT%H%M%S}",
             f"SUMMARY:{_ics_escape(job['subject'])}", f"DESCRIPTION:{_ics_escape(job['body'])}"]
    if job["location"]:
        lines.append(f"LOCATION:{_ics_escape(job['location'])}")
    lines += [f"ATTENDEE;RSVP=TRUE:mailto:{a}" for a in job["to"]]
    lines += ["END:VEVENT", "END:VCALENDAR"]
    d = DB_PATH.parent / "mails"
    d.mkdir(parents=True, exist_ok=True)
    path = d / f"rdv-{datetime.now():%Y%m%d-%H%M%S-%f}.ics"
    path.write_bytes(("\r\n".join(lines) + "\r\n").encode("utf-8"))
    return path


def _open_file(path):
    if os.name == "nt":
        try:
            os.startfile(str(path))  # type: ignore[attr-defined]
            return True
        except OSError:
            return False
    return False


def make_draft(body):
    """Brouillon de mail (jamais envoye). Les pieces jointes viennent des reglages, pas de la requete."""
    to = clean_mail_list(body.get("to") or [], "Destinataire")
    cc = clean_mail_list(body.get("cc") or [], "Copie")
    bcc = clean_mail_list(body.get("bcc") or [], "Copie cachée")
    if not (to or bcc):
        raise ApiError(400, "Aucun destinataire")
    if len(to) + len(cc) + len(bcc) > 300:
        raise ApiError(400, "300 destinataires maximum")
    subject, mbody = text(body.get("subject"), 300).strip(), text(body.get("body"), 20000)
    if not subject:
        raise ApiError(400, "L'objet du mail est vide")
    attach = []
    if body.get("attach"):
        with tx() as con:
            raw = get_setting(con, "mail_attach") or ""
        for pth in [x.strip() for x in raw.splitlines() if x.strip()]:
            if not Path(pth).is_file():
                raise ApiError(400, f"Pièce jointe introuvable : {pth}. Vérifie le chemin dans Paramètres.")
            attach.append(pth)
    job = {"kind": "mail", "to": to, "cc": cc, "bcc": bcc, "subject": subject, "body": mbody, "attach": attach}
    try:
        _outlook_job(job)
        return {"method": "outlook", "recipients": len(to) + len(cc) + len(bcc), "attachments": len(attach)}
    except LookupError as e:
        path = _write_eml(job, attach)
        opened = _open_file(path)
        return {"method": "eml", "path": str(path), "opened": opened, "reason": str(e), "recipients": len(to) + len(cc) + len(bcc), "attachments": len(attach)}


def make_meeting(body):
    to = clean_mail_list(body.get("to") or [], "Participant")
    if not to:
        raise ApiError(400, "Cette ligne n'a pas d'adresse mail")
    d, t = parse_date(body.get("date"), "Date"), body.get("time")
    if not (isinstance(t, str) and TIME_RE.match(t)):
        raise ApiError(400, "Heure invalide")
    minutes = int(float(body.get("minutes") or 60))
    if not 5 <= minutes <= 480:
        raise ApiError(400, "Durée invalide")
    subject = text(body.get("subject"), 300).strip()
    if not subject:
        raise ApiError(400, "L'objet du rendez-vous est vide")
    job = {"kind": "meeting", "to": to, "subject": subject, "body": text(body.get("body"), 20000),
           "location": text(body.get("location"), 200), "start": f"{d} {t}", "minutes": minutes}
    try:
        _outlook_job(job)
        return {"method": "outlook"}
    except LookupError as e:
        path = _write_ics(job)
        opened = _open_file(path)
        return {"method": "ics", "path": str(path), "opened": opened, "reason": str(e)}


# --------------------------------------------------------------------------- agenda (Outlook local ou fichier .ics)
_AGENDA_CACHE = {}

_PS_OUTLOOK = r"""
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$o = New-Object -ComObject Outlook.Application
$cal = $o.GetNamespace('MAPI').GetDefaultFolder(9)
$meName = ''
try { $meName = [string]$o.Session.CurrentUser.Name } catch { }
$items = $cal.Items
$items.IncludeRecurrences = $true
$items.Sort('[Start]')
$kw = @(($env:BUREAU_KW -split '\|') | Where-Object { $_ })
$s = (Get-Date).Date.AddDays(__BACK__)
$e = (Get-Date).Date.AddDays(__FWD__)
$f = "[Start] >= '" + $s.ToString('g') + "' AND [Start] < '" + $e.ToString('g') + "'"
$out = @()
foreach ($i in $items.Restrict($f)) {
  $subj = $i.Subject
  if ($i.Sensitivity -ge 2) { $subj = 'Privé' }
  $org = ''; $orgm = ''; $att = @(); $bd = ''
  if ($subj -ne 'Privé') { try { $org = [string]$i.Organizer } catch { } }
  $mine = $false
  try { $mine = ($i.MeetingStatus -eq 1) -or ($org -ne '' -and $org -eq $meName) } catch { }
  $hit = $false
  if ($subj -ne 'Privé') { foreach ($k in $kw) { if ($subj -like ('*' + $k + '*')) { $hit = $true; break } } }
  if ($hit) {
    try { $bd = [string]$i.Body; if ($bd.Length -gt 6000) { $bd = $bd.Substring(0, 6000) } } catch { }
    try { $ex = $i.GetOrganizer().GetExchangeUser(); if ($ex) { $orgm = [string]$ex.PrimarySmtpAddress } } catch { }
    foreach ($r in $i.Recipients) {
      $rm = ''
      try { $ex = $r.AddressEntry.GetExchangeUser(); if ($ex) { $rm = [string]$ex.PrimarySmtpAddress } else { $rm = [string]$r.Address } } catch { }
      $att += [pscustomobject]@{ name = [string]$r.Name; mail = $rm; type = [int]$r.Type }
      if ($att.Count -ge 20) { break }
    }
  }
  $out += [pscustomobject]@{ title = [string]$subj; start = $i.Start.ToString('yyyy-MM-ddTHH:mm'); end = $i.End.ToString('yyyy-MM-ddTHH:mm'); allday = [bool]$i.AllDayEvent; location = [string]$i.Location; busy = [int]$i.BusyStatus; organizer = $org; organizer_mail = $orgm; attendees = @($att); body = $bd; mine = [bool]$mine }
}
ConvertTo-Json -InputObject @($out) -Compress -Depth 6
"""


def agenda_outlook(back, fwd, kws=()):
    if os.name != "nt":
        raise ApiError(400, "La lecture d'Outlook ne fonctionne que sous Windows (Outlook classique installé).")
    script = _PS_OUTLOOK.replace("__BACK__", str(int(back))).replace("__FWD__", str(int(fwd)))
    enc = __import__("base64").b64encode(script.encode("utf-16-le")).decode()
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", enc],
                           capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60,
                           env={**os.environ, "BUREAU_KW": "|".join(re.sub(r"[*?\[\]|]", "", k) for k in kws)},
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    except (OSError, subprocess.SubprocessError) as e:
        raise ApiError(400, f"Impossible de lancer PowerShell : {e}")
    if r.returncode != 0:
        err = (r.stderr or "").strip().splitlines()
        hint = ("Outlook classique introuvable : le « nouvel Outlook » ne permet pas cette lecture. "
                "Désactive l'interrupteur « Nouvel Outlook » ou utilise un fichier .ics.") if "COM" in (r.stderr or "") else ""
        raise ApiError(400, f"Lecture d'Outlook impossible. {hint} ({err[0][:200] if err else 'erreur inconnue'})".strip())
    out = (r.stdout or "").strip()
    data = json.loads(out) if out else []
    data = data if isinstance(data, list) else [data]
    for e in data:
        if isinstance(e, dict):
            att = e.get("attendees")
            e["attendees"] = [x for x in (att if isinstance(att, list) else [att]) if isinstance(x, dict)]
            e["body"] = e["body"] if isinstance(e.get("body"), str) else ""
    return data


def _ics_unfold(txt):
    lines = []
    for ln in txt.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        if ln[:1] in (" ", "\t") and lines:
            lines[-1] += ln[1:]
        else:
            lines.append(ln)
    return lines


def _ics_dt(val):
    v = val.strip()
    try:
        if len(v) == 8:
            return datetime.strptime(v, "%Y%m%d"), True
        return datetime.strptime(v.rstrip("Z")[:15], "%Y%m%dT%H%M%S"), False
    except ValueError:
        return None, False


def agenda_ics(path, back, fwd):
    p = Path(path) if path else None
    if not p or not p.is_file():
        raise ApiError(400, "Fichier .ics introuvable. Vérifie le chemin dans Paramètres.")
    lines = _ics_unfold(p.read_text(encoding="utf-8", errors="replace"))
    lo = datetime.combine(date.today() + timedelta(days=back), datetime.min.time())
    hi = datetime.combine(date.today() + timedelta(days=fwd), datetime.min.time())
    out, ev = [], None
    for ln in lines:
        if ln == "BEGIN:VEVENT":
            ev = {}
        elif ln == "END:VEVENT" and ev is not None:
            st, allday = _ics_dt(ev.get("DTSTART", ""))
            en, _ = _ics_dt(ev.get("DTEND", ""))
            if st and lo <= st < hi:
                en = en or st
                out.append({"title": ev.get("SUMMARY", "(sans titre)").replace("\\,", ",").replace("\\n", " "),
                            "start": st.strftime("%Y-%m-%dT%H:%M"), "end": en.strftime("%Y-%m-%dT%H:%M"),
                            "allday": allday, "location": ev.get("LOCATION", "").replace("\\,", ","), "busy": 2,
                            "organizer": (ev.get("_org") or {}).get("name", ""), "organizer_mail": (ev.get("_org") or {}).get("mail", ""),
                            "attendees": ev.get("_att", []),
                            "body": ev.get("DESCRIPTION", "").replace("\\n", "\n").replace("\\N", "\n").replace("\\,", ",").replace("\\;", ";")[:6000]})
            ev = None
        elif ev is not None and ":" in ln:
            kfull, v = ln.split(":", 1)
            k = kfull.split(";")[0].upper()
            if k in ("ORGANIZER", "ATTENDEE"):
                cn = re.search(r'CN=("([^"]*)"|[^;:]*)', kfull)
                who = {"name": (cn.group(2) if cn and cn.group(2) is not None else (cn.group(1) if cn else "")).strip('"'),
                       "mail": v[7:] if v.lower().startswith("mailto:") else v, "type": 1}
                if k == "ORGANIZER":
                    ev["_org"] = who
                else:
                    ev.setdefault("_att", []).append(who)
            else:
                ev[k] = v
    out.sort(key=lambda e: e["start"])
    return out


def get_agenda(src, ics_path, back=0, fwd=7, kws=()):
    if src == "off":
        return {"source": "off", "events": []}
    key = (src, ics_path, back, fwd, tuple(kws))
    hit = _AGENDA_CACHE.get(key)
    if hit and time.time() - hit[0] < 60:
        return hit[1]
    events = agenda_outlook(back, fwd, kws) if src == "outlook" else agenda_ics(ics_path, back, fwd)
    res = {"source": src, "events": events, "at": datetime.now().isoformat(timespec="seconds")}
    _AGENDA_CACHE.clear()
    _AGENDA_CACHE[key] = (time.time(), res)
    return res


# --------------------------------------------------------------------------- rendez-vous de migration detectes dans l'agenda
def _norm(v):
    v = unicodedata.normalize("NFD", str(v or "").lower())
    return re.sub(r"\s+", " ", "".join(c for c in v if unicodedata.category(c) != "Mn")).strip()


def _lines(v):
    return [x.strip() for x in str(v or "").splitlines() if x.strip()]


def parse_person(name, last_first=False):
    n = re.sub(r"\s*[\(\[].*?[\)\]]\s*", " ", name or "").strip()
    if "," in n:
        last, first = [x.strip() for x in n.split(",", 1)]
        return first, last
    toks = n.split()
    caps = [t for t in toks if len(t) > 1 and t.isupper()]
    if caps and len(caps) < len(toks):
        return " ".join(t for t in toks if t not in caps), " ".join(caps)
    if len(toks) >= 2:
        if last_first:   # libellé « Nom/Prénom » : le nom vient en premier
            return " ".join(toks[1:]), toks[0]
        return toks[0], " ".join(toks[1:])
    return "", n


_BODY_FIELDS = {
    "person": ("nomprenom", "nometprenom", "nomprenomutilisateur", "utilisateur", "personne", "collaborateur", "nomdelutilisateur", "nomcomplet", "beneficiaire"),
    "lastname": ("nom", "nomdefamille"),
    "firstname": ("prenom",),
    "mail": ("mail", "email", "adressemail", "adresseemail", "courriel", "adressedemessagerie", "messagerie"),
    "uid": ("id", "identifiant", "matricule", "login", "iduser", "idutilisateur", "uid"),
    "pc": ("pc", "poste", "nomdupc", "nomduposte", "nomdeposte", "nomdelamachine", "hostname", "machine", "ordinateur", "nompc", "nomposte", "numerodepc"),
    "pc_model": ("modele", "modelepc", "modeledupc", "modeleordinateur", "typedepc", "modeledeposte", "marquemodele"),
    "service": ("service", "direction", "departement", "entite"),
}


def parse_body(body):
    """Lit les lignes « Libellé : valeur » du corps du rendez-vous. Retourne (champs reconnus, autres lignes utiles)."""
    lines = [re.sub(r"\s+", " ", x.replace("\u00a0", " ")).strip() for x in (body or "").replace("\r", "\n").split("\n")]
    lines = [x for x in lines if x]
    found, extras, i = {}, [], 0
    lab_re = re.compile(r"^([^:\t]{1,45}?)\s*[:\t]\s*(.*)$")
    while i < len(lines):
        m = lab_re.match(lines[i])
        if not m or len(lines[i]) > 300:
            i += 1
            continue
        label, val = m.group(1).strip(), m.group(2).strip()
        if not val and i + 1 < len(lines) and not lab_re.match(lines[i + 1]):   # valeur sur la ligne suivante
            val = lines[i + 1]
            i += 1
        i += 1
        key = re.sub(r"[^a-z0-9]", "", _norm(label))
        field = next((f for f, names in _BODY_FIELDS.items() if key in names), None)
        if field and val and field not in found:
            found[field] = (label, val)
        elif val and not field and len(extras) < 12:
            extras.append(f"{label} : {val}"[:200])
    return found, extras


def _tokens(v):
    return re.findall(r"[a-z0-9]+", _norm(v))


def _same_person(entry, org, orgm):
    """« Paul Martin » correspond à « MARTIN Paul » et à « Martin, Paul » : on compare les mots, pas leur ordre."""
    e = _norm(entry)
    if not e:
        return False
    if "@" in e:
        return e == _norm(orgm) or e == _norm(org)
    et, ot = set(_tokens(e)), set(_tokens(org))
    return bool(et) and et <= ot and (len(et) >= 2 or len(next(iter(et))) >= 3)


_SIEGE_CACHE = {}
_SIEGE_RAW = []   # [infos, (feuille, ligne, valeurs)...] du dernier classeur siege lu


def _sheet_names(path):
    src = Path(path)
    if not src.is_file():
        raise ApiError(400, f"Fichier introuvable : {path}")
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td) / "copie.zip"
        try:
            shutil.copyfile(src, tmp)
        except PermissionError:
            raise ApiError(423, "Fichier verrouillé, réessaie dans un instant")
        try:
            with zipfile.ZipFile(tmp) as z:
                return [x.get("name") for x in ET.fromstring(z.read("xl/workbook.xml")).find("m:sheets", XNS)]
        except zipfile.BadZipFile:
            raise ApiError(400, "Ce fichier n'est pas un classeur .xlsx/.xlsm")


def load_siege(path, sheet):
    """Classeur des migrations siege : retourne la liste des lignes (chacune = liste de textes normalises). Lecture seule."""
    p = Path(path)
    st = p.stat() if p.is_file() else None
    key = (path, sheet, st.st_mtime_ns if st else 0, st.st_size if st else 0)
    if key in _SIEGE_CACHE:
        return _SIEGE_CACHE[key]
    names = [sheet] if sheet else _sheet_names(path)
    out, raw, skipped = [], [], []
    for nm in names:
        try:
            rows = load_sheet_rows(path, nm)
        except ApiError:
            raise
        except Exception:   # feuille graphique ou structure inhabituelle : on la saute
            skipped.append(nm)
            continue
        for rn, r in sorted(rows.items()):
            vals = [str(v).strip() for _c, v in sorted(r.items()) if str(v).strip()]
            if vals:
                out.append([_norm(v) for v in vals])
                raw.append((nm, rn, vals))
    _SIEGE_CACHE.clear()
    _SIEGE_CACHE[key] = out
    _SIEGE_RAW[:] = [{"sheets": len(names), "skipped": skipped, "rows": len(out)}] + raw
    return out


def in_siege(rows, first, last, mail="", uid=""):
    """True si la personne figure dans le classeur siege (meme cellule, ou nom et prenom dans deux cellules de la meme ligne)."""
    f, l, m, u = _norm(first), _norm(last), _norm(mail), _norm(uid)
    ft, lt = set(_tokens(f)), set(_tokens(l))
    for cells in rows:
        if (m and m in cells) or (u and len(u) >= 4 and u in cells):
            return True
        if ft and lt:
            for c in cells:
                ct = set(_tokens(c))
                if ft <= ct and lt <= ct:
                    return True
            if f in cells and l in cells:
                return True
    return False


def mig_candidates(events, st, siege):
    """Rendez-vous dont l'objet contient un mot-cle ET dont la personne ne figure pas dans le classeur siege. Retourne (retenus, ecartes)."""
    kws = [_norm(x) for x in _lines(st["mig_keywords"])]
    me = _norm(st["my_name"])
    found, others = [], []
    for e in events:
        title = e.get("title") or ""
        nt = _norm(title)
        if title == "Privé" or not kws or not any(k in nt for k in kws):
            continue
        org, orgm = e.get("organizer") or "", e.get("organizer_mail") or ""
        key = hashlib.sha1(f"{e['start']}|{nt}|{_norm(org)}".encode()).hexdigest()[:16]
        cands = []
        for a in e.get("attendees") or []:
            if not isinstance(a, dict):   # export PowerShell tronqué : on ignore plutôt que planter
                continue
            an = _norm(a.get("name"))
            if (org and an == _norm(org)) or (me and me in an) or (orgm and (a.get("mail") or "").lower() == orgm.lower()):
                continue
            cands.append(a)
        who = cands[0] if len(cands) == 1 else None
        bf, extras = parse_body(e.get("body"))
        if "person" in bf:   # « Nom/Prénom : DUPONT Jean » dans le corps du rendez-vous
            first, last = parse_person(bf["person"][1], last_first=True)
        elif "lastname" in bf or "firstname" in bf:
            first, last = bf.get("firstname", ("", ""))[1], bf.get("lastname", ("", ""))[1]
        elif who:
            first, last = parse_person(who["name"])
        else:   # pas de participant unique : on essaie de retrouver le nom dans l'objet ("W11 Durand")
            segs = re.split(r"\s+[-–:|]\s+", title)
            clean = [x for x in segs if not any(k in _norm(x) for k in kws)]
            rest = clean[0] if len(segs) > 1 and len(clean) == 1 else title   # « Migration Office 365 - DUPONT Jean » ou « DUPONT Jean - Migration W11 »
            for k in _lines(st["mig_keywords"]) + ["windows", "poste", "pc", "rdv", "de", "du", "la", "le", "pour", "11"]:
                rest = re.sub(r"(?<!\w)" + re.escape(k) + r"(?!\w)", " ", rest, flags=re.I)
            rest = re.sub(r"[-–:|/_,]+", " ", rest).strip()
            first, last = parse_person(rest) if 0 < len(rest.split()) <= 3 else ("", "")
        mail = (bf.get("mail", ("", ""))[1] or "").strip()
        if not MAIL_RE.match(mail):
            mail = (who or {}).get("mail", "") if MAIL_RE.match((who or {}).get("mail", "")) else ""
        if (first or last or mail or bf.get("uid")) and in_siege(siege, first, last, mail, bf.get("uid", ("", ""))[1]):
            others.append({"title": title, "organizer": org or orgm or "(inconnu)", "start": e["start"], "siege": True})
            continue
        found.append({"key": key, "title": title, "start": e["start"], "allday": bool(e.get("allday")), "organizer": org or orgm,
                      "firstname": first, "lastname": last, "mail": mail,
                      "pc": bf.get("pc", ("", ""))[1][:60], "pc_model": bf.get("pc_model", ("", ""))[1][:120],
                      "uid": bf.get("uid", ("", ""))[1][:60], "service": bf.get("service", ("", ""))[1][:80], "extras": extras})
    return found, others


def _mig_settings(con):
    return {k: (get_setting(con, k) if get_setting(con, k) is not None else v) for k, v in {**MIG_AGENDA_DEFAULTS, "my_name": "", "agenda_source": "off", "ics_path": ""}.items()}


def mig_scan():
    with tx() as con:  # pas de verrou pendant la lecture d'Outlook
        st = _mig_settings(con)
    if st["agenda_source"] == "off":
        raise ApiError(400, "L'agenda est désactivé : choisis Outlook ou un fichier .ics dans Paramètres, « Agenda et Obsidian ».")
    if not st["mig_siege_path"]:
        raise ApiError(400, "Indique d'abord ton classeur des migrations siège (Paramètres, onglet « Migrations »), pour que l'appli sache quelles personnes sont du siège.")
    ag = get_agenda(st["agenda_source"], st["ics_path"], -(date.today().weekday() + 7), 60, tuple(_lines(st["mig_keywords"])))
    siege = load_siege(st["mig_siege_path"], st["mig_siege_sheet"])   # introuvable ou verrouillé : erreur claire, on ne devine pas
    found, others = mig_candidates(ag["events"], st, siege)
    with tx() as con:
        seen = {r["key"]: r["status"] for r in con.execute("SELECT key, status FROM mig_seen")}
        rows = {r["src_key"]: dict(r) for r in con.execute("SELECT * FROM migs WHERE src_key != ''")}
        manual = [dict(r) for r in con.execute("SELECT firstname, lastname, mail, interv_date FROM migs WHERE src_key = ''")]
    def in_table(f):   # ligne déjà saisie à la main ou créée par le bouton « RDV » : pas de doublon
        return any(r["interv_date"] == f["start"][:10] and (
            (f["mail"] and f["mail"].lower() == (r["mail"] or "").lower())
            or _same_person(f"{f['firstname']} {f['lastname']}", f"{r['firstname']} {r['lastname']}", r["mail"] or ""))
            for r in manual if f["firstname"] or f["lastname"] or f["mail"])
    already = [f for f in found if f["key"] not in seen and in_table(f)]
    found = [f for f in found if f not in already]
    for f in already:
        others.append({"title": f["title"], "organizer": f["organizer"], "start": f["start"], "intable": True})
    known = []
    for f in found:
        if f["key"] in seen:
            row = rows.get(f["key"])
            known.append({**f, "status": seen[f["key"]], "mig_id": row["id"] if row else None,
                          "row_name": f"{row['firstname']} {row['lastname']}".strip() if row else "",
                          "differs": bool(row and any(f[k] and f[k] != row[k] for k in ("firstname", "lastname", "mail", "uid", "pc", "pc_model", "service")))})
    return st, [f for f in found if f["key"] not in seen], known, others


def siege_test(q):
    """Cherche un texte dans le classeur siege et montre les lignes trouvees (pour comprendre pourquoi un nom n'est pas reconnu)."""
    with tx() as con:
        st = _mig_settings(con)
    if not st["mig_siege_path"]:
        raise ApiError(400, "Indique d'abord le chemin du classeur siège.")
    load_siege(st["mig_siege_path"], st["mig_siege_sheet"])
    info, raw = _SIEGE_RAW[0], _SIEGE_RAW[1:]
    toks = _tokens(q)
    hits = []
    if toks:
        for nm, rn, vals in raw:
            line = set(_tokens(" ".join(vals)))
            if all(t in line for t in toks):
                hits.append({"sheet": nm, "row": rn, "cells": [v[:60] for v in vals[:10]]})
                if len(hits) >= 8:
                    break
    return {"sheets": info["sheets"], "skipped": info["skipped"], "rows": info["rows"], "hits": hits}


_SG_ALIAS = {"w11": {"windows11", "win11", "w11"},
             "date": {"datedintervention", "dateintervention", "dateinterv", "intervention", "datedeladeintervention"},
             "service": {"service", "services"}, "last": {"nom"}, "first": {"prenom"}, "person": {"nomprenom", "prenomnom", "personne", "utilisateur"},
             "pc": {"pc", "nomdepc", "poste", "nomdeposte", "nomdupc", "hostname"}, "tech": {"technicien"}}
_SG_CACHE = {}


def _sg_key(v):
    return re.sub(r"[^a-z0-9]", "", _norm(v))


def read_siege_people(path, sheet=""):
    """Toutes les lignes « personne » du classeur siege : cherche les en-tetes (Windows 11 + Date d'intervention) dans chaque feuille.
    Retourne (lignes, feuilles_lues, feuilles_sans_tableau). Lecture seule (copie)."""
    p = Path(path)
    st = p.stat() if p.is_file() else None
    key = (path, sheet, st.st_mtime_ns if st else 0, st.st_size if st else 0)
    if key in _SG_CACHE:
        return _SG_CACHE[key]
    people, read, empty = [], 0, []
    for nm in ([sheet] if sheet else _sheet_names(path)):
        try:
            rows = load_sheet_rows(path, nm)
        except ApiError:
            raise
        except Exception:
            continue
        read += 1
        cols, n0 = None, len(people)
        for rn in sorted(rows):
            cells = rows[rn]
            keys = {c: _sg_key(v) for c, v in cells.items()}
            hdr = {}
            for c, k in keys.items():
                for f, names in _SG_ALIAS.items():
                    if k in names and f not in hdr.values():
                        hdr[c] = f
            if "w11" in hdr.values() and "date" in hdr.values():   # nouvelle ligne d'en-tetes
                cols = hdr
                continue
            if not cols:
                continue
            rec = {f: str(cells.get(c, "")).strip() for c, f in cols.items()}
            who = " ".join(x for x in (rec.get("first", ""), rec.get("last", "")) if x) or rec.get("person", "")
            if not who and not rec.get("pc"):
                continue
            people.append({"sheet": nm, "row": rn, "service": rec.get("service") or nm, "name": who, "pc": rec.get("pc", ""),
                           "tech": rec.get("tech", ""), "w11": _norm(rec.get("w11", "")).upper(), "date": excel_date(rec.get("date")) or ""})
        if len(people) == n0:
            empty.append(nm)
    _SG_CACHE.clear()
    _SG_CACHE[key] = (people, read, empty)
    return _SG_CACHE[key]


def _sg_bucket(r, today):
    w = r["w11"]
    if w == "OK":
        return "fait"
    if w == "N/A":
        return "na"
    if w == "NON":
        return "echec"
    if not r["date"]:
        return "sans_date"
    if r["date"] == today:
        return "aujourdhui"
    return "reporte" if r["date"] > today else "replanifier"


def siege_report(path, service=""):
    people, read, empty = read_siege_people(path, "")
    today = date.today().isoformat()
    groups = {}
    for r in people:
        g = groups.setdefault(r["service"], {"service": r["service"], "total": 0, **{k: 0 for k in ("fait", "na", "echec", "sans_date", "aujourdhui", "reporte", "replanifier")}})
        b = _sg_bucket(r, today)
        g[b] += 1
        if b != "na":
            g["total"] += 1
    out = {"today": today, "file": Path(path).name, "sheets_read": read, "sheets_empty": empty,
           "services": sorted(groups.values(), key=lambda g: g["service"].lower()), "rows": []}
    if service:
        out["rows"] = [{**r, "bucket": _sg_bucket(r, today)} for r in people if r["service"] == service]
        out["rows"].sort(key=lambda r: (r["date"] or "9999", r["name"].lower()))
    return out


def mig_restore(keys):
    """Remet des rendez-vous ignorés (ou dont la ligne a été supprimée) dans la liste des nouveaux."""
    _st, _new, known, _others = mig_scan()
    ok = [f["key"] for f in known if f["key"] in set(keys or []) and (f["status"] == "ignored" or f["mig_id"] is None)]
    with tx() as con:
        for k in ok:
            con.execute("DELETE FROM mig_seen WHERE key = ?", (k,))
    return {"restored": len(ok)}


def mig_refresh(keys):
    """Réécrit nom, mail, ID, PC, modèle et service des lignes importées avec ce que dit le rendez-vous aujourd'hui."""
    _st, _new, known, _others = mig_scan()
    want = set(keys or [])
    n = 0
    with tx() as con:
        for f in known:
            if f["mig_id"] is None or not f["differs"] or (want and f["key"] not in want):
                continue
            sets = {k: f[k] for k in ("firstname", "lastname", "mail", "uid", "pc", "pc_model", "service") if f[k]}
            if "firstname" in sets or "lastname" in sets:
                sets.setdefault("firstname", f["firstname"])
                sets.setdefault("lastname", f["lastname"])
            if f.get("extras"):
                old = con.execute("SELECT note FROM migs WHERE id = ?", (f["mig_id"],)).fetchone()["note"] or ""
                add = [x for x in f["extras"] if x not in old]
                if add:
                    sets["note"] = (old + "\n" + "\n".join(add)).strip()[:3000]
            con.execute(f"UPDATE migs SET {', '.join(k + ' = ?' for k in sets)} WHERE id = ?", [*sets.values(), f["mig_id"]])
            n += 1
    return {"updated": n}


def mig_import(keys, ignore):
    st, new, _known, _others = mig_scan()
    keys, ignore = set(keys or []), set(ignore or [])
    added = 0
    with tx() as con:
        for f in new:
            if f["key"] in ignore:
                con.execute("INSERT OR IGNORE INTO mig_seen(key, status, created_at) VALUES(?, 'ignored', ?)", (f["key"], now_iso()))
            elif f["key"] in keys:
                if con.execute("INSERT OR IGNORE INTO mig_seen(key, status, created_at) VALUES(?, 'imported', ?)", (f["key"], now_iso())).rowcount == 0:
                    continue
                last = f["lastname"] or ("" if f["firstname"] else "À compléter")
                note = "\n".join([f"Demandé par {f['organizer']} · {f['title']}"] + f.get("extras", []))
                m = clean_mig({"firstname": f["firstname"], "lastname": last, "mail": f["mail"], "uid": f.get("uid", ""), "pc": f.get("pc", ""),
                               "pc_model": f.get("pc_model", ""), "service": f.get("service", ""), "technician": st["my_name"], "contact": "PREVU",
                               "interv_date": f["start"][:10], "interv_time": None if f["allday"] else f["start"][11:16], "note": note})
                cols = ",".join(MIG_COLS)
                cur = con.execute(f"INSERT INTO migs({cols}, created_at) VALUES({','.join('?' * len(MIG_COLS))}, ?)",
                                  [m[c] for c in MIG_COLS] + [now_iso()])
                con.execute("UPDATE migs SET source = 'agenda', src_key = ? WHERE id = ?", (f["key"], cur.lastrowid))
                added += 1
    return {"added": added, "ignored": len([f for f in new if f["key"] in ignore])}


# --------------------------------------------------------------------------- export vers Obsidian
def _safe_name(n):
    n = re.sub(r'[\\/:*?"<>|#^\[\]]', " ", str(n)).strip().strip(".")
    return re.sub(r"\s+", " ", n)[:80] or "Sans nom"


def _mins(a, b):
    try:
        (h1, m1), (h2, m2) = (map(int, a.split(":")), map(int, b.split(":")))
        return (h2 * 60 + m2) - (h1 * 60 + m1)
    except Exception:
        return 0


def export_obsidian(con):
    root = (get_setting(con, "obsidian_path") or "").strip()
    if not root or not Path(root).is_dir():
        raise ApiError(400, "Dossier Obsidian introuvable. Indique le dossier de ton coffre dans Paramètres → Obsidian.")
    base = Path(root) / "Bureau"
    (base / "Quotidien").mkdir(parents=True, exist_ok=True)
    (base / "Projets").mkdir(exist_ok=True)
    head = "---\nbureau: auto\n---\n> Fichier généré par Bureau : il est réécrit à chaque export. Tes propres notes vont ailleurs dans ton coffre.\n\n"
    written = 0

    def put(path, content):
        nonlocal written
        path.write_text(head + content, encoding="utf-8", newline="\n")
        written += 1

    projects = {r["id"]: r["name"] for r in con.execute("SELECT id, name FROM projects")}
    pname = lambda pid: f"Projet - {_safe_name(projects[pid])}" if pid in projects else None
    notes = [dict(r) for r in con.execute("SELECT * FROM notes ORDER BY done, id DESC")]
    put(base / "Notes rapides.md", "# Notes rapides\n\n" + ("\n".join(
        f"- [{'x' if n['done'] else ' '}] " + n["text"].replace("\n", "\n  ") for n in notes) or "_Aucune note._") + "\n")

    logs = [dict(r) for r in con.execute("SELECT * FROM project_log ORDER BY date DESC, id DESC")]
    for pid, name in projects.items():
        mine = [l for l in logs if l["project_id"] == pid]
        pr = dict(con.execute("SELECT * FROM projects WHERE id = ?", (pid,)).fetchone())
        body = f"# {name}\n\n" + (pr["description"].strip() + "\n\n" if pr["description"].strip() else "") + "## Journal de bord\n\n"
        body += "\n".join(f"### {l['date']}\n{l['text']}\n" for l in mine) or "_Aucune entrée._\n"
        tasks = [dict(r) for r in con.execute("SELECT title, status, due_date FROM tasks WHERE project_id = ? ORDER BY status = 'done', due_date", (pid,))]
        if tasks:
            body += "\n## Tâches\n\n" + "\n".join(
                f"- [{'x' if t['status'] == 'done' else ' '}] {t['title']}" + (f" (échéance {t['due_date']})" if t["due_date"] and t["status"] != "done" else "") for t in tasks) + "\n"
        put(base / "Projets" / f"{pname(pid)}.md", body)

    days = {}
    day = lambda d: days.setdefault(d, {"done": [], "due": [], "hours": [], "log": [], "notes": []})
    for r in con.execute("SELECT title, done_at, due_date, status, project_id FROM tasks"):
        if r["done_at"]:
            day(r["done_at"][:10])["done"].append(r)
        elif r["due_date"] and r["status"] != "done":
            day(r["due_date"])["due"].append(r)
    for r in con.execute("SELECT * FROM entries"):
        day(r["date"])["hours"].append(dict(r))
    for l in logs:
        day(l["date"])["log"].append(l)
    for n in notes:
        day(n["created_at"][:10])["notes"].append(n)
    for d, c in sorted(days.items()):
        parts = [f"# {d}\n"]
        if c["hours"]:
            parts.append("## Heures\n" + "\n".join(
                f"- {TYPES.get(e['type'], e['type'])}" + (f" {e['start_time']}–{e['end_time']}" if e["start_time"] and e["end_time"] else "") + (f" · {e['note']}" if e["note"] else "") for e in c["hours"]) + "\n")
        if c["done"]:
            parts.append("## Tâches terminées\n" + "\n".join(
                f"- [x] {t['title']}" + (f" ([[{pname(t['project_id'])}]])" if pname(t["project_id"]) else "") for t in c["done"]) + "\n")
        if c["due"]:
            parts.append("## À faire ce jour\n" + "\n".join(
                f"- [ ] {t['title']}" + (f" ([[{pname(t['project_id'])}]])" if pname(t["project_id"]) else "") for t in c["due"]) + "\n")
        if c["log"]:
            parts.append("## Journal de bord\n" + "\n".join(
                f"- **[[{pname(l['project_id'])}]]** : {l['text']}".replace("\n", "\n  ") for l in c["log"] if pname(l["project_id"])) + "\n")
        if c["notes"]:
            parts.append("## Notes\n" + "\n".join(f"- {n['text']}".replace("\n", "\n  ") for n in c["notes"]) + "\n")
        put(base / "Quotidien" / f"{d}.md", "\n".join(parts))
    return {"folder": str(base), "files": written}



# --------------------------------------------------------------------------- lecture Excel
XNS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
R_ID = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
M_T = "{%s}t" % XNS["m"]
M_C = "{%s}c" % XNS["m"]


def read_excel_cells(path, sheet, cells):
    """Lit les valeurs (calculees) de quelques cellules d'un .xlsx/.xlsm, sans Excel ni module externe.

    On travaille sur une copie temporaire : le fichier peut rester ouvert par un collegue.
    """
    src = Path(path)
    if not src.is_file():
        raise ApiError(400, f"Fichier introuvable : {path}")
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td) / "copie.zip"
        try:
            shutil.copyfile(src, tmp)
        except PermissionError:
            raise ApiError(423, "Fichier verrouillé, réessaie dans un instant")
        try:
            z = zipfile.ZipFile(tmp)
        except zipfile.BadZipFile:
            raise ApiError(400, "Ce fichier n'est pas un classeur .xlsx/.xlsm")
        with z:
            wb = ET.fromstring(z.read("xl/workbook.xml"))
            sheets = wb.find("m:sheets", XNS)
            names = [s.get("name") for s in sheets]
            rid = next((s.get(R_ID) for s in sheets if s.get("name") == sheet), None)
            if not rid:
                raise ApiError(400, f"Feuille « {sheet} » introuvable. Feuilles : {', '.join(names)}")
            rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
            target = next(r.get("Target") for r in rels if r.get("Id") == rid)
            target = target.lstrip("/")
            if not target.startswith("xl/"):
                target = "xl/" + target
            shared = []
            if "xl/sharedStrings.xml" in z.namelist():
                root = ET.fromstring(z.read("xl/sharedStrings.xml"))
                shared = ["".join(t.text or "" for t in si.iter(M_T)) for si in root.findall("m:si", XNS)]
            wanted = set(cells.values())
            found = {}
            for c in ET.fromstring(z.read(target)).iter(M_C):
                ref = c.get("r")
                if ref not in wanted:
                    continue
                t, v = c.get("t"), c.find("m:v", XNS)
                if t == "s" and v is not None:
                    found[ref] = shared[int(v.text)]
                elif t == "inlineStr":
                    found[ref] = "".join(x.text or "" for x in c.iter(M_T))
                else:
                    found[ref] = v.text if v is not None else None
    out = {}
    for key, ref in cells.items():
        raw = found.get(ref)
        if raw in (None, ""):
            out[key] = 0
            continue
        try:
            out[key] = round(float(str(raw).replace(",", ".").replace(" ", "").replace(" ", "")))
        except ValueError:
            raise ApiError(400, f"La cellule {ref} ne contient pas un nombre (« {raw} »)")
    return out


# --------------------------------------------------------------------------- RDV (tableau CALENDRIER du fichier Avancement)
def col_index(letters):
    n = 0
    for ch in letters:
        n = n * 26 + ord(ch) - 64
    return n


def norm(v):
    """Minuscules, sans accents ni ponctuation : 'Nom de PC ' -> 'nomdepc'."""
    import unicodedata
    s = unicodedata.normalize("NFD", str(v or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]", "", s)


def excel_date(v):
    """Numero de serie Excel, ou texte jj/mm/aaaa, vers une date ISO."""
    if v in (None, ""):
        return None
    try:
        f = float(v)
        if 20000 < f < 80000:
            return (date(1899, 12, 30) + timedelta(days=int(f))).isoformat()
        return None
    except (TypeError, ValueError):
        pass
    m = re.match(r"^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})", str(v))
    if m:
        d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
        try:
            return date(y + 2000 if y < 100 else y, mo, d).isoformat()
        except ValueError:
            return None
    m = re.match(r"^\s*(\d{4})-(\d{2})-(\d{2})", str(v))
    return m.group(0).strip() if m else None


def excel_time(v):
    """Fraction de jour Excel, ou texte '9h30' / '09:30', vers 'HH:MM' (sinon le texte tel quel)."""
    if v in (None, ""):
        return ""
    try:
        f = float(v)
        if 0 <= f < 1:
            mins = round(f * 1440)
            return f"{mins // 60:02d}:{mins % 60:02d}"
    except (TypeError, ValueError):
        pass
    t = str(v).strip()
    m = re.match(r"^(\d{1,2})\s*[h:H]\s*(\d{2})?", t)
    return f"{int(m.group(1)):02d}:{m.group(2) or '00'}" if m else t


def _fmt_kind(code):
    """Type d'affichage (pct/date/time/num) d'apres un code de format Excel personnalise."""
    c = re.sub(r'"[^"]*"|\[[^\]]*\]|\\.', "", code or "").lower()
    if "%" in c:
        return "pct"
    has_date = any(ch in c for ch in "dy") or ("m" in c and "h" not in c and "s" not in c)
    has_time = "h" in c or "s" in c
    if has_date:
        return "date"
    return "time" if has_time else "num"


def _style_kinds(z):
    """Liste (indexee par numero de style de cellule) du type d'affichage : pct, date, time ou num."""
    if "xl/styles.xml" not in z.namelist():
        return []
    root = ET.fromstring(z.read("xl/styles.xml"))
    custom = {}
    nf = root.find("m:numFmts", XNS)
    if nf is not None:
        for f in nf:
            custom[int(f.get("numFmtId"))] = f.get("formatCode")
    out = []
    xfs = root.find("m:cellXfs", XNS)
    for xf in (xfs if xfs is not None else []):
        i = int(xf.get("numFmtId") or 0)
        if i in (9, 10):
            out.append("pct")
        elif i in (14, 15, 16, 17):
            out.append("date")
        elif i in (18, 19, 20, 21, 45, 46, 47):
            out.append("time")
        elif i == 22:
            out.append("date")
        elif i in custom:
            out.append(_fmt_kind(custom[i]))
        else:
            out.append("num")
    return out


def load_sheet_rows(path, sheet, kinds=False):
    """Retourne {numero_de_ligne: {numero_de_colonne: valeur}} d'une feuille, sur une copie temporaire du fichier.

    Avec kinds=True, retourne aussi {ligne: {colonne: 'text'|'num'|'pct'|'date'|'time'}} (format d'affichage).
    """
    src = Path(path)
    if not src.is_file():
        raise ApiError(400, f"Fichier introuvable : {path}")
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td) / "copie.zip"
        try:
            shutil.copyfile(src, tmp)
        except PermissionError:
            raise ApiError(423, "Fichier verrouillé, réessaie dans un instant")
        try:
            z = zipfile.ZipFile(tmp)
        except zipfile.BadZipFile:
            raise ApiError(400, "Ce fichier n'est pas un classeur .xlsx/.xlsm")
        with z:
            wb = ET.fromstring(z.read("xl/workbook.xml"))
            sheets = wb.find("m:sheets", XNS)
            names = [x.get("name") for x in sheets]
            rid = next((x.get(R_ID) for x in sheets if x.get("name") == sheet), None)
            if not rid:
                raise ApiError(400, f"Feuille « {sheet} » introuvable. Feuilles : {', '.join(names)}")
            rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
            target = next(r.get("Target") for r in rels if r.get("Id") == rid).lstrip("/")
            if not target.startswith("xl/"):
                target = "xl/" + target
            shared = []
            if "xl/sharedStrings.xml" in z.namelist():
                root = ET.fromstring(z.read("xl/sharedStrings.xml"))
                shared = ["".join(t.text or "" for t in si.iter(M_T)) for si in root.findall("m:si", XNS)]
            style_kinds = _style_kinds(z) if kinds else []
            rows, kmap = {}, {}
            with z.open(target) as fh:
                for _, c in ET.iterparse(fh):
                    if c.tag != M_C:
                        continue
                    m = re.match(r"^([A-Z]+)(\d+)$", c.get("r") or "")
                    if m:
                        t, v = c.get("t"), c.find("m:v", XNS)
                        textual = t in ("s", "inlineStr", "str")
                        if t == "s" and v is not None:
                            val = shared[int(v.text)]
                        elif t == "inlineStr":
                            val = "".join(x.text or "" for x in c.iter(M_T))
                        elif t in ("e", "b"):
                            val = None
                        else:
                            val = v.text if v is not None else None
                        if val not in (None, ""):
                            r_, c_ = int(m.group(2)), col_index(m.group(1))
                            rows.setdefault(r_, {})[c_] = val
                            si = int(c.get("s") or 0)
                            kmap.setdefault(r_, {})[c_] = "text" if textual else (
                                style_kinds[si] if si < len(style_kinds) else "num")
                    c.clear()
    return (rows, kmap) if kinds else rows


RDV_FIELDS = {"date": "date", "heures": "time", "heure": "time", "nomdepc": "pc", "pc": "pc",
              "personne": "person", "personnes": "person", "service": "service", "type": "type",
              "technicien": "tech", "statut": "status"}
_RDV_CACHE = {}


def read_calendar(path, sheet):
    """Lit le tableau CALENDRIER : repere l'en-tete (colonnes DATE + Heures) puis lit les lignes en dessous."""
    st = Path(path).stat() if Path(path).is_file() else None
    key = (path, sheet, st.st_mtime_ns if st else 0, st.st_size if st else 0)
    if key in _RDV_CACHE:
        return _RDV_CACHE[key]
    items = _calendar_from_rows(load_sheet_rows(path, sheet), sheet)
    _RDV_CACHE.clear()
    _RDV_CACHE[key] = items
    return items


def _calendar_header(rows):
    """(ligne d'en-tete, {colonne: champ}) du tableau CALENDRIER, ou (None, {}).

    On part de la colonne « DATE » voisine de « Heures », puis on prend les en-tetes colles a elles :
    un autre tableau de la meme ligne (avec aussi une colonne « Service ») n'est pas confondu avec lui.
    """
    for r in sorted(rows):
        row = rows[r]
        fields = {c: RDV_FIELDS.get(norm(v)) for c, v in row.items()}
        for dc in sorted(c for c, f in fields.items() if f == "date"):
            if not any(fields.get(dc + d) == "time" for d in (1, -1)):
                continue
            lo = hi = dc
            while lo - 1 in row:
                lo -= 1
            while hi + 1 in row:
                hi += 1
            lo = max(lo, dc - 2)  # l'en-tete DATE est la 1re colonne du tableau (ou presque)
            found = {}
            for c in range(lo, hi + 1):
                f = fields.get(c)
                if f and f not in found.values():
                    found[c] = f
            return r, found
    return None, {}


def _calendar_from_rows(rows, sheet):
    header_row, cols = _calendar_header(rows)
    if header_row is None:
        raise ApiError(400, "Tableau CALENDRIER introuvable : je cherche une ligne d'en-têtes avec « DATE » et « Heures » "
                            f"dans la feuille « {sheet} ».")
    items = []
    for r in sorted(x for x in rows if x > header_row):
        rec = {f: rows[r].get(c) for c, f in cols.items()}
        day = excel_date(rec.get("date"))
        if not day:
            continue
        items.append({
            "date": day, "time": excel_time(rec.get("time")),
            "pc": str(rec.get("pc") or "").strip(), "person": str(rec.get("person") or "").strip(),
            "service": str(rec.get("service") or "").strip(), "type": str(rec.get("type") or "").strip(),
            "tech": str(rec.get("tech") or "").strip(), "status": str(rec.get("status") or "").strip(),
        })
    items.sort(key=lambda i: (i["date"], i["time"]))
    return items


def next_work_day(work_days, d):
    n = d + timedelta(days=1)
    for _ in range(7):
        if n.isoweekday() in work_days:
            break
        n += timedelta(days=1)
    return n


def rdv_overview(path, sheet, work_days):
    if not path or not sheet:
        return {"configured": False}
    items = read_calendar(path, sheet)  # lecture du fichier, hors verrou de la base
    today = date.today()
    nxt = next_work_day(work_days or [1, 2, 3, 4, 5], today)
    return {
        "configured": True, "today": today.isoformat(), "next_date": nxt.isoformat(),
        "items_today": [i for i in items if i["date"] == today.isoformat()],
        "items_next": [i for i in items if i["date"] == nxt.isoformat()],
        "upcoming": sum(1 for i in items if i["date"] > nxt.isoformat()),
        "read_at": now_iso(), "file": Path(path).name,
    }


# --------------------------------------------------------------------------- page Avancement (toute la feuille)
_AV_CACHE = {}


def _fmt_cell(val, kind):
    """Cellule brute -> {v: texte affiche, n: nombre (ou None), k: type}. Les pourcentages sont en points (0.34 -> 34)."""
    if kind == "text":
        return {"v": str(val).strip(), "n": None, "k": "text"}
    if kind == "date":
        d = excel_date(val)
        return {"v": f"{d[8:10]}/{d[5:7]}/{d[:4]}" if d else str(val), "n": None, "k": "date"}
    if kind == "time":
        return {"v": excel_time(val), "n": None, "k": "time"}
    try:
        f = float(str(val).replace(",", "."))
    except ValueError:
        return {"v": str(val).strip(), "n": None, "k": "text"}
    if kind == "pct":
        n = round(f * 100, 1)
        return {"v": (f"{n:.0f}" if abs(n - round(n)) < 0.05 else f"{n:.1f}".replace(".", ",")) + " %", "n": n, "k": "pct"}
    n = round(f, 2)
    txt = f"{int(n)}" if abs(n - round(n)) < 0.005 else f"{n:.2f}".rstrip("0").replace(".", ",")
    return {"v": txt, "n": n, "k": "num"}


def _blocks(rows):
    """Regroupe les cellules non vides en blocs (tableaux) : cellules voisines = meme bloc."""
    cells = {(r, c) for r, cs in rows.items() for c in cs}
    parent = {k: k for k in cells}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for (r, c) in cells:
        for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
            o = (r + dr, c + dc)
            if o in cells:
                parent[find((r, c))] = find(o)
    groups = {}
    for k in cells:
        groups.setdefault(find(k), []).append(k)
    boxes = [{"cells": set(g), "r0": min(r for r, _ in g), "r1": max(r for r, _ in g),
              "c0": min(c for _, c in g), "c1": max(c for _, c in g)} for g in groups.values()]
    merged = True
    while merged:  # deux blocs dont les rectangles se chevauchent n'en font qu'un
        merged = False
        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                a, b = boxes[i], boxes[j]
                if a["r0"] <= b["r1"] and b["r0"] <= a["r1"] and a["c0"] <= b["c1"] and b["c0"] <= a["c1"]:
                    a["cells"] |= b["cells"]
                    a.update(r0=min(a["r0"], b["r0"]), r1=max(a["r1"], b["r1"]),
                             c0=min(a["c0"], b["c0"]), c1=max(a["c1"], b["c1"]))
                    del boxes[j]
                    merged = True
                    break
            if merged:
                break
    return sorted(boxes, key=lambda b: (b["r0"], b["c0"]))


def _block_table(box, rows, kmap, idx):
    rlist = sorted({r for r, _ in box["cells"]})
    clist = sorted({c for _, c in box["cells"]})

    def cell(r, c):
        if (r, c) in box["cells"]:
            return _fmt_cell(rows[r][c], kmap[r][c])
        return {"v": "", "n": None, "k": "text"}

    grid = [[cell(r, c) for c in clist] for r in rlist]
    title, header = "", None
    if len(grid) > 1 and len(clist) > 1 and sum(1 for x in grid[0] if x["v"]) == 1:
        title = next(x["v"] for x in grid[0] if x["v"])
        grid = grid[1:]
    if len(grid) > 1:
        filled = [x for x in grid[0] if x["v"]]
        if len(filled) >= 2 and sum(1 for x in filled if x["k"] == "text") * 2 >= len(filled):
            header = [x["v"] for x in grid[0]]
            grid = grid[1:]
    truncated = len(grid) > 400
    body = []
    for row in grid[:400]:
        label = norm(row[0]["v"]) if row else ""
        body.append({"total": label.startswith("total"), "cells": row})
    numeric = [i for i in range(len(clist))
               if sum(1 for r in body if r["cells"][i]["n"] is not None) * 2 >= max(1, sum(1 for r in body if r["cells"][i]["v"]))
               and any(r["cells"][i]["n"] is not None for r in body)]
    return {"id": idx, "title": title, "header": header or [""] * len(clist), "has_header": header is not None,
            "rows": body, "numeric": numeric, "truncated": truncated, "total_rows": len(grid)}


def _like(q):
    return "%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"


def global_search(con, q):
    """Recherche dans tout : taches, projets, journaux, notes et RDV du fichier Avancement."""
    q = q.strip()
    out = []
    if len(q) < 2:
        return out
    lk = _like(q)
    for r in con.execute("SELECT id, title, status FROM tasks WHERE title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' ORDER BY id DESC LIMIT 15", (lk, lk)):
        out.append({"type": "task", "id": r["id"], "title": r["title"], "sub": "Tâche · " + str(r["status"])})
    for r in con.execute("SELECT id, name, description FROM projects WHERE name LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' LIMIT 10", (lk, lk)):
        out.append({"type": "project", "id": r["id"], "title": r["name"], "sub": "Projet"})
    for r in con.execute("SELECT l.id, l.project_id, l.date, l.text, p.name FROM project_log l JOIN projects p ON p.id = l.project_id WHERE l.text LIKE ? ESCAPE '\\' ORDER BY l.date DESC LIMIT 10", (lk,)):
        out.append({"type": "log", "id": r["project_id"], "title": r["text"][:90], "sub": f"Journal · {r['name']} · {r['date']}"})
    for r in con.execute("SELECT id, text FROM notes WHERE text LIKE ? ESCAPE '\\' ORDER BY id DESC LIMIT 10", (lk,)):
        out.append({"type": "note", "id": r["id"], "title": r["text"][:90], "sub": "Note"})
    for r in con.execute("SELECT id, firstname, lastname, pc, mail FROM migs WHERE firstname LIKE ? ESCAPE '\\' OR lastname LIKE ? ESCAPE '\\' OR pc LIKE ? ESCAPE '\\' OR mail LIKE ? ESCAPE '\\' OR uid LIKE ? ESCAPE '\\' LIMIT 10", (lk, lk, lk, lk, lk)):
        out.append({"type": "mig", "id": r["id"], "title": f"{r['firstname']} {r['lastname']}".strip() or r["pc"], "sub": f"Migration hors siège · {r['pc']}"})
    ql = q.lower()
    glob = global_rdv(con)
    n = 0
    for pr in con.execute("SELECT id, name, excel FROM projects").fetchall():
        src = project_avancement_source(json.loads(pr["excel"]), glob)
        if not src or n >= 15:
            continue
        try:
            rdv = read_avancement(*src)["rdv"]
        except Exception:
            continue
        for i in rdv:
            if n >= 15:
                break
            if ql in f"{i.get('pc','')} {i.get('person','')} {i.get('service','')} {i.get('tech','')}".lower():
                out.append({"type": "rdv", "id": pr["id"], "title": f"{i.get('pc') or '?'} · {i.get('person') or ''}".strip(" ·"),
                            "sub": f"RDV · {i.get('date')} {i.get('time') or ''} · {pr['name']}"})
                n += 1
    return out



HOST_RE = re.compile(r"^[A-Za-z0-9]([A-Za-z0-9._-]{0,251}[A-Za-z0-9])?$")


def check_host(host):
    """Un poste est-il allume ? Ping d'abord, puis simple test de connexion TCP (le ping est souvent bloque par le pare-feu)."""
    try:
        socket.gethostbyname(host)
    except OSError:
        return {"state": "dns"}
    win = os.name == "nt"
    cmd = ["ping", "-n", "1", "-w", "1500", host] if win else ["ping", "-c", "1", "-W", "2", host]
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=6,
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0) if win else 0)
        out = r.stdout or ""
        if re.search(r"ttl=", out, re.I):
            m = re.search(r"(?:time|temps)\s*[=<]\s*(\d+)", out, re.I)
            return {"state": "up", "via": "ping", "ms": int(m.group(1)) if m else None}
    except (OSError, subprocess.SubprocessError):
        pass
    for port in (445, 135, 3389):
        try:
            with socket.create_connection((host, port), timeout=1.5):
                return {"state": "up", "via": "tcp"}
        except ConnectionRefusedError:
            return {"state": "up", "via": "tcp"}
        except OSError:
            continue
    return {"state": "down"}


def ping_hosts(hosts):
    from concurrent.futures import ThreadPoolExecutor
    hosts = list(dict.fromkeys(hosts))[:300]
    with ThreadPoolExecutor(max_workers=24) as ex:
        return dict(zip(hosts, ex.map(check_host, hosts)))



def read_avancement(path, sheet):
    """Toute la feuille : tableaux detectes (synthese) + RDV du CALENDRIER. Lecture seule, fichier copie."""
    st = Path(path).stat() if Path(path).is_file() else None
    key = (path, sheet, st.st_mtime_ns if st else 0, st.st_size if st else 0)
    if key in _AV_CACHE:
        return _AV_CACHE[key]
    rows, kmap = load_sheet_rows(path, sheet, kinds=True)
    header_row, cols = _calendar_header(rows)
    boxes = _blocks(rows)
    calendar, tables, notes = None, [], []
    for b in boxes:
        is_cal = header_row is not None and any(r >= header_row and c in cols for r, c in b["cells"])
        if is_cal:
            calendar = b
        elif len(b["cells"]) == 1:  # une cellule isolee : titre ou remarque, pas un tableau
            (r1, c1), = b["cells"]
            notes.append(_fmt_cell(rows[r1][c1], kmap[r1][c1])["v"])
        else:
            tables.append(_block_table(b, rows, kmap, len(tables)))
    rdv, rdv_error = [], ""
    try:
        rdv = _calendar_from_rows(rows, sheet)
    except ApiError as e:
        rdv_error = e.msg
    res = {"file": Path(path).name, "sheet": sheet, "read_at": now_iso(), "tables": tables, "notes": notes,
           "rdv": rdv, "rdv_error": rdv_error, "cells": len(sum((list(v) for v in rows.values()), []))}
    _AV_CACHE.clear()
    _AV_CACHE[key] = res
    return res


# --------------------------------------------------------------------------- chrono
def timer_state(con):
    tid = get_setting(con, "timer_id")
    entry = None
    if tid:
        r = con.execute("SELECT * FROM entries WHERE id = ?", (int(tid),)).fetchone()
        if r and r["end_time"] is None:
            entry = row_to_entry(r)
        else:  # entree supprimee ou terminee a la main : on nettoie
            for k in ("timer_id", "timer_started", "pause_since"):
                set_setting(con, k, None)
    pause_since = get_setting(con, "pause_since") if entry else None
    return {
        "running": entry is not None,
        "paused": pause_since is not None,
        "entry": entry,
        "started_at": get_setting(con, "timer_started") if entry else None,
        "pause_since": pause_since,
    }


def timer_action(con, action):
    st = timer_state(con)
    now = datetime.now().replace(microsecond=0)
    if action == "start":
        if st["running"]:
            raise ApiError(409, "Le chrono tourne déjà")
        cur = con.execute(
            "INSERT INTO entries(date, start_time, type) VALUES(?, ?, 'travail')",
            (now.date().isoformat(), now.strftime("%H:%M")),
        )
        set_setting(con, "timer_id", cur.lastrowid)
        set_setting(con, "timer_started", now.isoformat())
    elif action not in ("pause", "resume", "stop"):
        raise ApiError(404, "Action inconnue")
    elif not st["running"]:
        raise ApiError(409, "Aucun chrono en cours")
    elif action == "pause":
        if st["paused"]:
            raise ApiError(409, "Déjà en pause")
        set_setting(con, "pause_since", now.isoformat())
    else:  # resume / stop
        if st["paused"]:
            since = datetime.fromisoformat(st["pause_since"])
            add = round((now - since).total_seconds() / 60)
            con.execute("UPDATE entries SET pause_min = pause_min + ? WHERE id = ?",
                        (add, st["entry"]["id"]))
            set_setting(con, "pause_since", None)
        elif action == "resume":
            raise ApiError(409, "Le chrono n'est pas en pause")
        if action == "stop":
            con.execute("UPDATE entries SET end_time = ? WHERE id = ?",
                        (now.strftime("%H:%M"), st["entry"]["id"]))
            set_setting(con, "timer_id", None)
            set_setting(con, "timer_started", None)
    return timer_state(con)


# --------------------------------------------------------------------------- export
def csv_safe(value):
    """Evite l'injection de formules a l'ouverture dans Excel."""
    s = str(value)
    return "'" + s if s[:1] in ("=", "+", "-", "@") else s


def export_csv(con, frm, to):
    rows = [row_to_entry(r) for r in con.execute(
        "SELECT * FROM entries WHERE date BETWEEN ? AND ? ORDER BY date, start_time", (frm, to))]
    daily = float(get_setting(con, "daily_target"))
    buf = io.StringIO()
    w = csv.writer(buf, delimiter=";")
    w.writerow(["Date", "Type", "Début", "Fin", "Pause (min)", "Durée (h)", "Note"])
    total = 0
    for e in rows:
        m = entry_minutes(e, daily)
        total += m
        w.writerow([e["date"], TYPES[e["type"]], e["start"] or "", e["end"] or "",
                    e["pause_min"], f"{m / 60:.2f}".replace(".", ","), csv_safe(e["note"])])
    w.writerow([])
    w.writerow(["Total", "", "", "", "", f"{total / 60:.2f}".replace(".", ","), ""])
    return ("﻿" + buf.getvalue()).encode("utf-8")  # BOM pour qu'Excel lise l'UTF-8


# --------------------------------------------------------------------------- mise a jour
UPDATABLE = {"app.py", "lancer.bat", "README.md", "config.example.json"}


def apply_update(data):
    """Installe une nouvelle version a partir d'un zip. Les donnees et config.json ne sont jamais touches."""
    try:
        z = zipfile.ZipFile(io.BytesIO(data))
    except zipfile.BadZipFile:
        raise ApiError(400, "Ce fichier n'est pas un zip valide")
    with z:
        names = z.namelist()
        roots = sorted((n for n in names if n.endswith("app.py") and n.count("/") <= 1), key=len)
        if not roots:
            raise ApiError(400, "Zip invalide : app.py introuvable")
        root = roots[0][: -len("app.py")]
        files = {}
        for n in names:
            if not n.startswith(root) or n.endswith("/"):
                continue
            rel = n[len(root):]
            parts = rel.split("/")
            if ".." in parts or rel.startswith("/") or "\\" in rel:
                continue
            if rel in UPDATABLE or (parts[0] == "static" and len(parts) > 1):
                files[rel] = z.read(n)
    if "static/index.html" not in files:
        raise ApiError(400, "Zip invalide : static/index.html introuvable")
    try:
        compile(files["app.py"], "app.py", "exec")
    except SyntaxError as e:
        raise ApiError(400, f"app.py invalide dans le zip : {e}")
    if b"def apply_update" not in files["app.py"] or b"class Handler" not in files["app.py"]:
        raise ApiError(400, "Ce zip ne contient pas une version de Bureau")
    m = re.search(rb'^VERSION = "([^"]+)"', files["app.py"], re.M)
    new_version = m.group(1).decode() if m else "?"

    # Sauvegarde du code actuel pour pouvoir revenir en arriere
    bdir = BASE / "anciennes_versions" / f"{VERSION}_{datetime.now():%Y%m%d-%H%M%S}"
    bdir.mkdir(parents=True)
    for f in UPDATABLE:
        if (BASE / f).exists():
            shutil.copy2(BASE / f, bdir / f)
    if STATIC.exists():
        shutil.copytree(STATIC, bdir / "static")

    new_static = BASE / "static.new"
    shutil.rmtree(new_static, ignore_errors=True)
    for rel, content in files.items():
        if rel.startswith("static/"):
            dest = (new_static / rel[len("static/"):]).resolve()
            if not dest.is_relative_to(new_static.resolve()):
                continue
        else:
            dest = BASE / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(content)
    shutil.rmtree(STATIC, ignore_errors=True)
    new_static.rename(STATIC)
    log.info("Mise à jour %s -> %s installée", VERSION, new_version)
    return new_version


# --------------------------------------------------------------------------- mise a jour GitHub
class _DropAuthOnRedirect(urllib.request.HTTPRedirectHandler):
    """GitHub redirige les telechargements vers un autre domaine : on n'y envoie pas le jeton."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        new = super().redirect_request(req, fp, code, msg, headers, newurl)
        if new is not None and urlparse(newurl).hostname != urlparse(req.full_url).hostname:
            new.remove_header("Authorization")
        return new


# Le proxy de Windows (si l'entreprise en utilise un) est detecte automatiquement par urllib
GH_OPENER = urllib.request.build_opener(_DropAuthOnRedirect)


def gh_request(url, accept="application/vnd.github+json", limit=20_000_000):
    headers = {"Accept": accept, "User-Agent": f"Bureau/{VERSION}", "X-GitHub-Api-Version": "2022-11-28"}
    if CFG.get("github_token"):
        headers["Authorization"] = f"Bearer {CFG['github_token']}"
    try:
        with GH_OPENER.open(urllib.request.Request(url, headers=headers), timeout=30) as r:
            data = r.read(limit + 1)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise ApiError(502, "Dépôt ou fichier introuvable sur GitHub (dépôt privé sans jeton ?)")
        if e.code in (401, 403):
            raise ApiError(502, f"GitHub refuse l'accès ({e.code}) : vérifie le jeton, ou réessaie dans une heure")
        raise ApiError(502, f"GitHub a répondu avec l'erreur {e.code}")
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        reason = getattr(e, "reason", e)
        raise ApiError(502, f"Impossible de joindre GitHub ({reason}). Le réseau ou le proxy le bloque peut-être.")
    if len(data) > limit:
        raise ApiError(413, "Fichier de mise à jour trop volumineux")
    return data


def version_tuple(v):
    return tuple(int(x) for x in re.findall(r"\d+", v or "")[:3]) or (0,)


def latest_release():
    """Lit la version ecrite dans app.py sur la branche main du depot (pas besoin de release GitHub)."""
    repo = (CFG.get("update_repo") or "").strip()
    if not re.fullmatch(r"[\w.-]+/[\w.-]+", repo):
        raise ApiError(400, "Aucun dépôt GitHub de mise à jour n'est configuré")
    api_url = f"https://api.github.com/repos/{repo}"
    src = gh_request(f"{api_url}/contents/app.py?ref=main", accept="application/vnd.github.raw")
    m = re.search(rb'^VERSION = "([^"]+)"', src, re.M)
    if not m:
        raise ApiError(502, "Version introuvable dans le dépôt")
    latest = m.group(1).decode()
    notes = ""
    try:
        notes = json.loads(gh_request(f"{api_url}/commits/main"))["commit"]["message"].split("\n\nCo-Authored")[0]
    except (ApiError, KeyError, ValueError):
        pass
    return {
        "current": VERSION, "latest": latest, "newer": version_tuple(latest) > version_tuple(VERSION),
        "name": latest, "notes": notes, "published_at": None, "html_url": f"https://github.com/{repo}",
        "asset_url": f"{api_url}/zipball/main", "repo": repo,
    }


# =========================================================================== HTTP
MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
}
CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'")


class Handler(BaseHTTPRequestHandler):
    server_version = "Bureau/" + VERSION

    def log_message(self, fmt, *args):
        pass

    # -- envoi
    def _send(self, code, body=b"", ctype="application/json; charset=utf-8", extra=None):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if body:
            self.wfile.write(body)

    def _json(self, code, obj):
        self._send(code, json.dumps(obj, ensure_ascii=False).encode("utf-8"))

    def _raw(self, ctype, limit):
        # Un Content-Type non "simple" force un preflight CORS : un site externe ne peut pas ecrire ici
        if not self.headers.get("Content-Type", "").startswith(ctype):
            raise ApiError(415, f"Content-Type {ctype} requis")
        n = int(self.headers.get("Content-Length") or 0)
        if n > limit:
            raise ApiError(413, "Requête trop volumineuse")
        return self.rfile.read(n) if n else b""

    def _body(self):
        raw = self._raw("application/json", 1_000_000) or b"{}"
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            raise ApiError(400, "JSON invalide")

    # -- routage
    def do_GET(self):
        self._dispatch("GET")

    def do_POST(self):
        self._dispatch("POST")

    def do_PUT(self):
        self._dispatch("PUT")

    def do_DELETE(self):
        self._dispatch("DELETE")

    def _dispatch(self, method):
        if self.headers.get("Host", "") not in ALLOWED_HOSTS:
            return self._send(403, b"Forbidden", "text/plain")
        url = urlparse(self.path)
        try:
            if url.path.startswith("/api/"):
                return self._api(method, url)
            if method != "GET":
                raise ApiError(405, "Méthode non autorisée")
            return self._static(url.path)
        except ApiError as e:
            self._json(e.code, {"error": e.msg})
        except Exception as e:
            log.exception("Erreur sur %s %s", method, self.path)
            self._json(500, {"error": f"Erreur interne : {e}"})

    def _static(self, path):
        if path in ("", "/"):
            path = "/index.html"
        p = (STATIC / path.lstrip("/")).resolve()
        if not p.is_relative_to(STATIC.resolve()) or not p.is_file():
            raise ApiError(404, "Introuvable")
        self._send(200, p.read_bytes(), MIME.get(p.suffix, "application/octet-stream"),
                   {"Content-Security-Policy": CSP})

    def _api(self, method, url):
        global RESTART
        parts = [p for p in url.path[len("/api/"):].split("/") if p]
        q = parse_qs(url.query)

        def arg(k):
            v = q.get(k)
            return v[0] if v else None

        body = None
        if method in ("POST", "PUT") and parts != ["update"]:
            body = self._body()

        match (method, parts):
            # ----------------------------------------------------------- heures
            case ("GET", ["entries"]):
                frm, to = range_params(arg("from"), arg("to"))
                with tx() as con:
                    res = [row_to_entry(r) for r in con.execute(
                        "SELECT * FROM entries WHERE date BETWEEN ? AND ? "
                        "ORDER BY date, start_time", (frm, to))]
                return self._json(200, res)

            case ("POST", ["entries"]):
                vals = clean_entry(body)
                with tx() as con:
                    cur = con.execute(
                        "INSERT INTO entries(date, start_time, end_time, pause_min, type, note, "
                        "lunch_start, lunch_end, breaks_min, portion) "
                        "VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", vals)
                    res = row_to_entry(con.execute(
                        "SELECT * FROM entries WHERE id = ?", (cur.lastrowid,)).fetchone())
                return self._json(201, res)

            case ("PUT", ["entries", eid]):
                vals = clean_entry(body)
                with tx() as con:
                    cur = con.execute(
                        "UPDATE entries SET date=?, start_time=?, end_time=?, pause_min=?, "
                        "type=?, note=?, lunch_start=?, lunch_end=?, breaks_min=?, portion=? WHERE id=?",
                        (*vals, to_id(eid)))
                    if cur.rowcount == 0:
                        raise ApiError(404, "Entrée introuvable")
                    res = row_to_entry(con.execute(
                        "SELECT * FROM entries WHERE id = ?", (to_id(eid),)).fetchone())
                    timer_state(con)  # nettoie le chrono si on a ferme l'entree en cours
                return self._json(200, res)

            case ("DELETE", ["entries", eid]):
                with tx() as con:
                    if con.execute("DELETE FROM entries WHERE id = ?", (to_id(eid),)).rowcount == 0:
                        raise ApiError(404, "Entrée introuvable")
                    timer_state(con)
                return self._json(200, {"ok": True})

            case ("GET", ["timer"]):
                with tx() as con:
                    res = timer_state(con)
                return self._json(200, res)

            case ("POST", ["timer", action]):
                with tx() as con:
                    res = timer_action(con, action)
                return self._json(200, res)

            case ("GET", ["export.csv"]):
                frm, to = range_params(arg("from"), arg("to"))
                with tx() as con:
                    data = export_csv(con, frm, to)
                return self._send(200, data, "text/csv; charset=utf-8", {
                    "Content-Disposition": f'attachment; filename="heures_{frm}_{to}.csv"'})

            # ----------------------------------------------------------- taches
            case ("GET", ["tasks"]):
                with tx() as con:
                    res = [row_to_task(r) for r in con.execute(
                        "SELECT * FROM tasks ORDER BY position, id")]
                return self._json(200, res)

            case ("POST", ["tasks"]):
                with tx() as con:
                    t = clean_task(con, body)
                    if "position" not in body:
                        mx = con.execute("SELECT MAX(position) FROM tasks WHERE status = ?",
                                         (t["status"],)).fetchone()[0]
                        t["position"] = (mx or 0) + 1
                    cols = ", ".join(TASK_COLS)
                    cur = con.execute(
                        f"INSERT INTO tasks({cols}, created_at, done_at) "
                        f"VALUES({', '.join('?' * len(TASK_COLS))}, ?, ?)",
                        (*[t[c] for c in TASK_COLS], now_iso(),
                         now_iso() if t["status"] == "done" else None))
                    res = get_task(con, cur.lastrowid)
                return self._json(201, res)

            case ("PUT", ["tasks", tid]):
                # Mise a jour partielle : on fusionne avec l'existant puis on revalide tout
                with tx() as con:
                    old = get_task(con, to_id(tid))
                    t = clean_task(con, {**old, **body})
                    if t["status"] == "done":
                        done_at = old["done_at"] if old["status"] == "done" else now_iso()
                    else:
                        done_at = None
                    spawn = old["status"] != "done" and t["status"] == "done" and t["repeat"]
                    if spawn:
                        make_next_occurrence(con, t)
                        t["repeat"] = ""  # l'historique ne se repete plus : la suivante porte la recurrence
                    con.execute(
                        f"UPDATE tasks SET {', '.join(c + ' = ?' for c in TASK_COLS)}, done_at = ? "
                        f"WHERE id = ?", (*[t[c] for c in TASK_COLS], done_at, old["id"]))
                    res = get_task(con, old["id"])
                    res["spawned"] = bool(spawn)
                return self._json(200, res)

            case ("DELETE", ["tasks", tid]):
                with tx() as con:
                    if con.execute("DELETE FROM tasks WHERE id = ?", (to_id(tid),)).rowcount == 0:
                        raise ApiError(404, "Tâche introuvable")
                return self._json(200, {"ok": True})

            # ----------------------------------------------------------- projets
            case ("GET", ["projects"]):
                with tx() as con:
                    stats = project_stats(con)
                    res = [row_to_project(r, stats, global_rdv(con)) for r in con.execute(
                        "SELECT * FROM projects ORDER BY status = 'done', name COLLATE NOCASE")]
                return self._json(200, res)

            case ("POST", ["projects"]):
                p = clean_project(body)
                with tx() as con:
                    cols = list(p)
                    cur = con.execute(
                        f"INSERT INTO projects({', '.join(cols)}, created_at) "
                        f"VALUES({', '.join('?' * len(cols))}, ?)", (*p.values(), now_iso()))
                    res = get_project(con, cur.lastrowid)
                return self._json(201, res)

            case ("PUT", ["projects", pid]):
                p = clean_project(body)
                with tx() as con:
                    get_project(con, to_id(pid))
                    con.execute(f"UPDATE projects SET {', '.join(k + ' = ?' for k in p)} WHERE id = ?",
                                (*p.values(), to_id(pid)))
                    res = get_project(con, to_id(pid))
                return self._json(200, res)

            case ("DELETE", ["projects", pid]):
                with tx() as con:
                    if con.execute("DELETE FROM projects WHERE id = ?", (to_id(pid),)).rowcount == 0:
                        raise ApiError(404, "Projet introuvable")
                return self._json(200, {"ok": True})

            case ("POST", ["projects", pid, "sync"]):
                with tx() as con:
                    p = get_project(con, to_id(pid))
                ex = p["excel"]
                if not ex.get("path") or not ex.get("sheet") or not ex.get("cells"):
                    raise ApiError(400, "Source Excel non configurée (fichier, feuille et cellules)")
                values = read_excel_cells(ex["path"], ex["sheet"], ex["cells"])  # hors verrou : lecture lente
                with tx() as con:
                    counters = {**p["counters"], **values}
                    con.execute("UPDATE projects SET counters = ?, synced_at = ? WHERE id = ?",
                                (json.dumps(counters), now_iso(), p["id"]))
                    res = get_project(con, p["id"])
                return self._json(200, res)

            case ("GET", ["projects", pid, "log"]):
                with tx() as con:
                    res = [dict(r) for r in con.execute(
                        "SELECT * FROM project_log WHERE project_id = ? ORDER BY date DESC, id DESC",
                        (to_id(pid),))]
                return self._json(200, res)

            case ("POST", ["projects", pid, "log"]):
                txt = text(body.get("text"), 5000)
                if not txt:
                    raise ApiError(400, "Le texte est vide")
                day = parse_date(body.get("date") or date.today().isoformat())
                with tx() as con:
                    get_project(con, to_id(pid))
                    cur = con.execute(
                        "INSERT INTO project_log(project_id, date, text, created_at) VALUES(?, ?, ?, ?)",
                        (to_id(pid), day, txt, now_iso()))
                    res = dict(con.execute("SELECT * FROM project_log WHERE id = ?",
                                           (cur.lastrowid,)).fetchone())
                return self._json(201, res)

            case ("PUT", ["log", lid]):
                txt = text(body.get("text"), 5000)
                if not txt:
                    raise ApiError(400, "Le texte est vide")
                day = parse_date(body.get("date") or date.today().isoformat())
                with tx() as con:
                    if con.execute("UPDATE project_log SET text = ?, date = ? WHERE id = ?", (txt, day, to_id(lid))).rowcount == 0:
                        raise ApiError(404, "Entrée introuvable")
                    res = dict(con.execute("SELECT * FROM project_log WHERE id = ?", (to_id(lid),)).fetchone())
                return self._json(200, res)

            case ("DELETE", ["log", lid]):
                with tx() as con:
                    if con.execute("DELETE FROM project_log WHERE id = ?", (to_id(lid),)).rowcount == 0:
                        raise ApiError(404, "Note introuvable")
                return self._json(200, {"ok": True})

            # ----------------------------------------------------------- systeme
            case ("GET", ["settings"]):
                with tx() as con:
                    res = public_settings(con)
                return self._json(200, res)

            case ("PUT", ["settings"]):
                try:
                    values = clean_settings(body)
                except (TypeError, ValueError):
                    raise ApiError(400, "Valeur numérique invalide")
                with tx() as con:
                    for k, v in values.items():
                        set_setting(con, k, v)
                    res = public_settings(con)
                return self._json(200, res)

            case ("GET", ["rdv"]):
                with tx() as con:
                    src = avancement_source(con) or ("", "")
                    wd = json.loads(get_setting(con, "work_days"))
                return self._json(200, rdv_overview(*src, wd))

            case ("GET", ["avancement"]):
                pid = to_id(arg("project")) if arg("project") else None
                with tx() as con:
                    cfg = avancement_source(con, pid)
                if not cfg:
                    return self._json(200, {"configured": False})
                return self._json(200, {"configured": True, **read_avancement(*cfg)})

            case ("GET", ["agenda"]):
                try:
                    back = max(-30, min(0, int(arg("back") or 0)))
                    fwd = max(1, min(60, int(arg("days") or 7)))
                except ValueError:
                    raise ApiError(400, "Paramètres invalides")
                with tx() as con:  # on ne garde pas le verrou pendant la lecture d'Outlook (peut etre lente)
                    src, ics = get_setting(con, "agenda_source") or "off", get_setting(con, "ics_path") or ""
                return self._json(200, get_agenda(src, ics, back, fwd))

            case ("POST", ["obsidian", "export"]):
                with tx() as con:
                    return self._json(200, export_obsidian(con))

            case ("GET", ["migs"]):
                with tx() as con:
                    res = [row_to_mig(r) for r in con.execute("SELECT * FROM migs ORDER BY COALESCE(interv_date, '9999'), lastname, firstname")]
                return self._json(200, res)

            case ("POST", ["migs"]):
                m = clean_mig(body)
                with tx() as con:
                    cols = ",".join(MIG_COLS)
                    cur = con.execute(f"INSERT INTO migs({cols}, created_at) VALUES({','.join('?' * len(MIG_COLS))}, ?)",
                                      [m[c] for c in MIG_COLS] + [now_iso()])
                    res = row_to_mig(con.execute("SELECT * FROM migs WHERE id = ?", (cur.lastrowid,)).fetchone())
                return self._json(200, res)

            case ("POST", ["migs", "import"]):
                rows = body.get("rows")
                if not isinstance(rows, list) or not rows or len(rows) > 2000:
                    raise ApiError(400, "Aucune ligne à importer (2000 maximum)")
                added, skipped = 0, 0
                with tx() as con:
                    for raw in rows:
                        try:
                            m = clean_mig(raw if isinstance(raw, dict) else {})
                        except ApiError:
                            skipped += 1
                            continue
                        con.execute(f"INSERT INTO migs({','.join(MIG_COLS)}, created_at) VALUES({','.join('?' * len(MIG_COLS))}, ?)",
                                    [m[c] for c in MIG_COLS] + [now_iso()])
                        added += 1
                return self._json(200, {"added": added, "skipped": skipped})

            case ("PUT", ["migs", mid]):
                with tx() as con:
                    old = con.execute("SELECT * FROM migs WHERE id = ?", (to_id(mid),)).fetchone()
                    if not old:
                        raise ApiError(404, "Ligne introuvable")
                    m = clean_mig({**row_to_mig(old), **body})
                    con.execute("UPDATE migs SET " + ", ".join(f"{c} = ?" for c in MIG_COLS) + " WHERE id = ?",
                                [m[c] for c in MIG_COLS] + [old["id"]])
                    res = row_to_mig(con.execute("SELECT * FROM migs WHERE id = ?", (old["id"],)).fetchone())
                return self._json(200, res)

            case ("GET", ["migs", "agenda"]):
                _st, new, known, others = mig_scan()
                return self._json(200, {"new": new, "known": len(known),
                                        "siege_count": sum(1 for x in others if x.get("siege")),
                                        "intable_count": sum(1 for x in others if x.get("intable")),
                                        "known_list": sorted(known, key=lambda x: x["start"])[:40]})

            case ("GET", ["avancement", "rapport"]):
                pid = to_id(arg("project")) if arg("project") else None
                with tx() as con:
                    cfg = avancement_source(con, pid)
                    sg = get_setting(con, "mig_siege_path") or ""
                paths = [x.strip().strip('"') for x in ((cfg[0] if cfg else ""), sg) if x and x.strip()]
                paths = list(dict.fromkeys(paths))
                if not paths:
                    raise ApiError(400, "Aucun fichier à lire : relie le fichier Excel au projet (fiche du projet) ou indique le classeur siège (Paramètres, onglet « Migrations »).")
                ok = next((x for x in paths if Path(x).is_file()), None)
                if not ok:
                    raise ApiError(400, "Fichier introuvable. Chemins essayés : " + " | ".join(paths))
                return self._json(200, {**siege_report(ok, arg("service") or ""), "path": ok})

            case ("GET", ["migs", "siege-test"]):
                return self._json(200, siege_test((q.get("q") or [""])[0]))

            case ("POST", ["migs", "agenda", "restore"]):
                return self._json(200, mig_restore(body.get("keys")))

            case ("POST", ["migs", "agenda", "refresh"]):
                return self._json(200, mig_refresh(body.get("keys")))

            case ("POST", ["migs", "agenda"]):
                return self._json(200, mig_import(body.get("keys"), body.get("ignore")))

            case ("POST", ["migs", "bulk"]):
                ids = [to_id(x) for x in (body.get("ids") or [])][:500]
                field = body.get("field")
                if field not in MIG_STATE_COLS:
                    raise ApiError(400, "Colonne invalide")
                val = text(body.get("value"), 20).upper()
                if val not in MIG_STATES:
                    raise ApiError(400, f"État invalide : {val}")
                with tx() as con:
                    for i in ids:
                        con.execute(f"UPDATE migs SET {field} = ? WHERE id = ?", (val, i))
                return self._json(200, {"updated": len(ids)})

            case ("POST", ["mail", "draft"]):
                return self._json(200, make_draft(body))

            case ("POST", ["mail", "meeting"]):
                return self._json(200, make_meeting(body))

            case ("DELETE", ["migs", mid]):
                with tx() as con:
                    con.execute("DELETE FROM migs WHERE id = ?", (to_id(mid),))
                return self._json(200, {"ok": True})

            case ("GET", ["search"]):
                with tx() as con:
                    res = global_search(con, arg("q") or "")
                return self._json(200, res)

            case ("GET", ["notes"]):
                with tx() as con:
                    res = [dict(r) for r in con.execute("SELECT * FROM notes ORDER BY done, id DESC")]
                return self._json(200, res)

            case ("POST", ["notes"]):
                ntext = str(body.get("text") or "").strip()[:2000]
                if not ntext:
                    raise ApiError(400, "Note vide")
                with tx() as con:
                    cur = con.execute("INSERT INTO notes(text, created_at) VALUES(?, ?)", (ntext, now_iso()))
                    res = dict(con.execute("SELECT * FROM notes WHERE id = ?", (cur.lastrowid,)).fetchone())
                return self._json(200, res)

            case ("PUT", ["notes", nid]):
                with tx() as con:
                    old = con.execute("SELECT * FROM notes WHERE id = ?", (to_id(nid),)).fetchone()
                    if not old:
                        raise ApiError(404, "Note introuvable")
                    ntext = str(body["text"]).strip()[:2000] if "text" in body else old["text"]
                    if not ntext:
                        raise ApiError(400, "Note vide")
                    done = int(bool(body["done"])) if "done" in body else old["done"]
                    con.execute("UPDATE notes SET text = ?, done = ? WHERE id = ?", (ntext, done, old["id"]))
                    res = dict(con.execute("SELECT * FROM notes WHERE id = ?", (old["id"],)).fetchone())
                return self._json(200, res)

            case ("DELETE", ["notes", nid]):
                with tx() as con:
                    con.execute("DELETE FROM notes WHERE id = ?", (to_id(nid),))
                return self._json(200, {"ok": True})

            case ("POST", ["ping"]):
                asked = [h.strip() for h in (body.get("hosts") or []) if isinstance(h, str)]
                if body.get("free"):
                    # Liste collée à la main : noms de machine valides uniquement, 150 maximum
                    hosts = [h for h in asked if HOST_RE.match(h)][:150]
                else:
                    pid = to_id(body["project"]) if body.get("project") else None
                    with tx() as con:
                        cfg = avancement_source(con, pid)
                    if not cfg:
                        raise ApiError(400, "Aucun fichier Avancement relié")
                    # Seuls les postes qui figurent dans le fichier peuvent être testés
                    allowed = {i["pc"] for i in read_avancement(*cfg)["rdv"] if i.get("pc")}
                    hosts = [h for h in asked if h in allowed and HOST_RE.match(h)]
                return self._json(200, {"results": ping_hosts(hosts), "at": datetime.now().isoformat(timespec="seconds")})

            case ("GET", ["info"]):
                backups = sorted(BACKUP_DIR.glob("bureau-*.db")) if BACKUP_DIR.exists() else []
                return self._json(200, {
                    "version": VERSION, "db_path": str(DB_PATH), "url": URL,
                    "update_repo": CFG.get("update_repo") or "",
                    "backup_dir": str(BACKUP_DIR), "backups": len(backups),
                    "last_backup": backups[-1].name if backups else None,
                })

            case ("POST", ["backup"]):
                target = backup_db(force=True)
                return self._json(200, {"path": str(target)})

            case ("GET", ["update", "check"]):
                rel = latest_release()
                rel.pop("asset_url", None)
                return self._json(200, rel)

            case ("POST", ["update", "github"]):
                rel = latest_release()
                if not rel["newer"]:
                    raise ApiError(409, f"Tu as déjà la dernière version ({VERSION})")
                data = gh_request(rel["asset_url"], accept="application/vnd.github+json")
                new_version = apply_update(data)
                self._json(200, {"ok": True, "version": new_version})
                RESTART = True
                threading.Thread(target=SERVER.shutdown, daemon=True).start()
                return None

            case ("POST", ["update"]):
                data = self._raw("application/zip", 20_000_000)
                new_version = apply_update(data)
                self._json(200, {"ok": True, "version": new_version})
                RESTART = True
                threading.Thread(target=SERVER.shutdown, daemon=True).start()
                return None

            case ("POST", ["shutdown"]):
                self._json(200, {"ok": True})
                threading.Thread(target=SERVER.shutdown, daemon=True).start()
                return None

        raise ApiError(404, "Route inconnue")


# =========================================================================== lancement
def already_running():
    try:
        with socket.create_connection(("127.0.0.1", PORT), timeout=0.5):
            return True
    except OSError:
        return False


def open_window():
    """Ouvre l'interface dans une fenetre Edge sans barre d'adresse (sinon navigateur par defaut)."""
    if not CFG.get("open_window", True) or os.environ.get("BUREAU_NO_WINDOW"):
        return
    if sys.platform == "win32":
        for root in (os.environ.get("ProgramFiles(x86)"), os.environ.get("ProgramFiles")):
            exe = Path(root or "") / "Microsoft" / "Edge" / "Application" / "msedge.exe"
            if root and exe.exists():
                subprocess.Popen([str(exe), f"--app={URL}", "--window-size=1440,900"])
                return
    webbrowser.open(URL)


def main():
    global SERVER
    if os.environ.get("BUREAU_NO_WINDOW"):  # redemarrage apres mise a jour : on attend la liberation du port
        for _ in range(50):
            if not already_running():
                break
            time.sleep(0.2)
    if already_running():  # deja lance : on ouvre juste une fenetre
        open_window()
        return
    init_db()
    threading.Thread(target=backup_loop, daemon=True).start()
    SERVER = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)  # local uniquement
    log.info("Bureau %s sur %s (base : %s)", VERSION, URL, DB_PATH)
    print(f"Bureau {VERSION} -> {URL}\nBase : {DB_PATH}\nCtrl+C pour arrêter.")
    threading.Timer(0.5, open_window).start()
    try:
        SERVER.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        SERVER.server_close()
    if RESTART:
        log.info("Redémarrage après mise à jour")
        env = dict(os.environ, BUREAU_NO_WINDOW="1")
        flags = getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
        subprocess.Popen([sys.executable, str(BASE / "app.py")], cwd=str(BASE), env=env,
                         creationflags=flags if sys.platform == "win32" else 0)
    else:
        log.info("Arrêt du serveur")


if __name__ == "__main__":
    main()
