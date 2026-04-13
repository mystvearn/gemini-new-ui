"""
Mock data tool for the clinic TypeScript mock-data.ts file.

Two modes:
  1. shift   - Shift all `date: "YYYY-MM-DD"` fields in a mock-data.ts file
               forward (or backward) by N days. Optionally restrict to
               appointments with a given status (e.g. "booked").
  2. generate - Emit a fresh mock-data.ts with randomly generated
               patients, doctors, appointments, tasks, and a face-match
               alert, following the same schema.

Usage:
  python mock_data_tool.py shift    --input mock-data.ts --output mock-data.ts --days 1 [--status booked]
  python mock_data_tool.py generate --output mock-data.ts [--patients 10] [--appointments 25] [--seed 42] [--base-date 2026-04-10]
"""

from __future__ import annotations

import argparse
import random
import re
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Optional

# ---------- Shared constants ----------

FIRST_NAMES_F = ["Jane", "Sarah", "Emily", "Lisa", "Maria", "Olivia", "Ava", "Mia", "Sophia", "Chloe"]
FIRST_NAMES_M = ["Michael", "Robert", "David", "James", "Kevin", "Daniel", "Ethan", "Liam", "Noah", "Lucas"]
LAST_NAMES = ["Doe", "Chen", "Williams", "Garcia", "Johnson", "Thompson", "Anderson", "Wilson",
              "Rodriguez", "Brown", "Smith", "Martinez", "Davis", "Miller", "Taylor"]

INSURANCE = ["Blue Cross", "Aetna", "United Health", "Medicare", "Cigna", "Blue Shield", "Kaiser"]
DOCTOR_NAMES = ["Dr. Smith", "Dr. Patel", "Dr. Wong", "Dr. Martinez"]
DOCTOR_DEFS = [
    ("d1", "Dr. Smith",    "General Practice"),
    ("d2", "Dr. Patel",    "Internal Medicine"),
    ("d3", "Dr. Wong",     "Pediatrics"),
    ("d4", "Dr. Martinez", "Family Medicine"),
]

APPT_TYPES = ["scheduled", "walk-in"]
APPT_STATUSES = ["booked", "waiting", "examining", "payment", "completed"]
TRIAGE = ["routine", "standard", "follow-up", "urgent"]
REASONS = [
    "Annual checkup", "Follow-up consultation", "Medication review", "Persistent cough",
    "Blood pressure check", "Lab results review", "Physical therapy follow-up",
    "Chronic care management", "New patient consultation", "Diabetes management review",
    "Skin allergy consultation", "Cardiac follow-up", "Prenatal checkup",
    "Back pain evaluation", "Eye exam referral", "Vaccination appointment",
    "Blood test results", "Headache evaluation", "Chest discomfort",
    "Flu symptoms", "Joint pain consultation", "Allergic reaction",
]
TIMES = ["9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM",
         "12:00 PM", "1:00 PM", "1:30 PM", "2:00 PM", "2:30 PM", "3:00 PM",
         "3:30 PM", "4:00 PM", "4:30 PM"]


# ---------- Mode 1: shift dates ----------

DATE_LINE_RE = re.compile(r'(date:\s*")(\d{4}-\d{2}-\d{2})(")')
STATUS_LINE_RE = re.compile(r'status:\s*"([^"]+)"')
OBJECT_SPLIT_RE = re.compile(r"\{[^{}]*\}", re.DOTALL)


def shift_dates(src: str, days: int, only_status: Optional[str]) -> str:
    """Shift every date field forward by `days`. If `only_status` is set,
    only objects whose status matches are affected."""

    def shift_one(m: re.Match) -> str:
        original = m.group(2)
        new_date = (datetime.strptime(original, "%Y-%m-%d") + timedelta(days=days)).strftime("%Y-%m-%d")
        return f"{m.group(1)}{new_date}{m.group(3)}"

    if only_status is None:
        return DATE_LINE_RE.sub(shift_one, src)

    # Per-object: find each {...} block and only rewrite dates when status matches.
    def process_object(block: re.Match) -> str:
        block_text = block.group(0)
        status_match = STATUS_LINE_RE.search(block_text)
        if status_match and status_match.group(1) == only_status:
            return DATE_LINE_RE.sub(shift_one, block_text)
        return block_text

    return OBJECT_SPLIT_RE.sub(process_object, src)


# ---------- Mode 2: generate from scratch ----------

def rand_phone(rng: random.Random) -> str:
    return f"(555) {rng.randint(100, 999)}-{rng.randint(1000, 9999)}"


def rand_dob(rng: random.Random) -> str:
    year = rng.randint(1950, 2005)
    month = rng.randint(1, 12)
    day = rng.randint(1, 28)
    return f"{year:04d}-{month:02d}-{day:02d}"


def iso_days_from(base: date, offset: int) -> str:
    return (base + timedelta(days=offset)).isoformat()


def ts_line(obj: dict, indent: int = 2) -> str:
    """Render a Python dict as a TypeScript object literal (strings double-quoted)."""
    pad = " " * indent
    inner_pad = " " * (indent + 2)
    parts = []
    for k, v in obj.items():
        parts.append(f"{inner_pad}{k}: {ts_value(v, indent + 2)},")
    return "{\n" + "\n".join(parts) + f"\n{pad}}}"


def ts_value(v, indent: int) -> str:
    if isinstance(v, bool):
        return "true" if v else "false"
    if v is None:
        return "undefined"
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, str):
        escaped = v.replace('\\', '\\\\').replace('"', '\\"')
        return f'"{escaped}"'
    if isinstance(v, list):
        if not v:
            return "[]"
        items = [ts_value(x, indent + 2) for x in v]
        joined = ", ".join(items)
        return f"[{joined}]"
    if isinstance(v, dict):
        return ts_line(v, indent)
    if isinstance(v, _Raw):
        return v.code
    raise TypeError(f"Cannot serialize {type(v)}")


class _Raw:
    """Marker to emit raw TS code (e.g. `mockPatients[0]`)."""
    def __init__(self, code: str):
        self.code = code


def generate(num_patients: int, num_appointments: int, base_date: date, seed: int) -> str:
    rng = random.Random(seed)

    # ---- patients ----
    patients = []
    for i in range(1, num_patients + 1):
        gender = rng.choice(["female", "male"])
        first = rng.choice(FIRST_NAMES_F if gender == "female" else FIRST_NAMES_M)
        last = rng.choice(LAST_NAMES)
        has_face = rng.random() < 0.5
        has_insurance = rng.random() < 0.85
        has_balance = rng.random() < 0.4
        has_visits = rng.random() < 0.9

        p = {"id": f"p{i}", "firstName": first, "lastName": last,
             "dateOfBirth": rand_dob(rng), "gender": gender,
             "phone": rand_phone(rng),
             "email": f"{first[0].lower()}.{last.lower()}@email.com"}
        if has_insurance:
            p["insuranceProvider"] = rng.choice(INSURANCE)
            p["insuranceExpiry"] = iso_days_from(base_date, rng.randint(30, 540))
        p["hasFaceData"] = has_face
        if has_face:
            p["profileImage"] = f"https://i.pravatar.cc/150?u={first.lower()}{i}"
        if has_balance:
            p["outstandingBalance"] = round(rng.uniform(25, 400), 2)
        else:
            p["outstandingBalance"] = 0
        if has_visits:
            p["lastVisit"] = iso_days_from(base_date, -rng.randint(1, 120))
            p["visitCount"] = rng.randint(1, 15)
        else:
            p["visitCount"] = 0
        patients.append(p)

    # ---- doctors ----
    doctors = []
    for did, name, spec in DOCTOR_DEFS:
        doctors.append({"id": did, "name": name, "specialty": spec,
                        "available": rng.random() < 0.75,
                        "queueLength": rng.randint(0, 6)})

    # ---- appointments ----
    appointments = []
    for i in range(1, num_appointments + 1):
        p_idx = rng.randrange(num_patients)
        appt = {
            "id": f"a{i}",
            "patient": _Raw(f"mockPatients[{p_idx}]"),
            "doctor": rng.choice(DOCTOR_NAMES),
            "time": rng.choice(TIMES),
            "date": iso_days_from(base_date, rng.randint(-4, 7)),
            "type": rng.choice(APPT_TYPES),
            "status": rng.choice(APPT_STATUSES),
            "reason": rng.choice(REASONS),
            "triageCategory": rng.choice(TRIAGE),
        }
        if rng.random() < 0.1:
            appt["missingDocuments"] = ["Updated insurance card"]
        appointments.append(appt)

    # ---- tasks ----
    task_types = ["confirmation", "follow-up", "symptom-check"]
    tasks = []
    for i in range(1, 6):
        p_idx = rng.randrange(num_patients)
        t_type = rng.choice(task_types)
        details = {"visitReason": rng.choice(REASONS),
                   "doctor": rng.choice(DOCTOR_NAMES)}
        if t_type != "confirmation":
            details["visitDate"] = iso_days_from(base_date, -rng.randint(0, 5))
        if t_type == "symptom-check":
            details["medication"] = rng.choice(["Lisinopril 10mg", "Metformin 500mg", "Atorvastatin 20mg"])
            details["questions"] = [
                "How are you feeling today?",
                "Any side effects from the medication?",
                "Has your primary symptom improved?",
            ]
        tasks.append({
            "id": f"t{i}",
            "type": t_type,
            "patient": _Raw(f"mockPatients[{p_idx}]"),
            "dueDate": iso_days_from(base_date, rng.randint(0, 3)),
            "priority": rng.choice(["low", "medium", "high"]),
            "status": "pending",
            "details": details,
        })

    face_alert = {
        "id": "fm1",
        "patient": _Raw("mockPatients[0]"),
        "appointment": _Raw("mockAppointments[0]"),
        "matchConfidence": round(rng.uniform(85, 99.9), 1),
        "timestamp": _Raw("new Date().toISOString()"),
    }

    def render_list(name: str, ts_type: str, items: list) -> str:
        body = ",\n  ".join(ts_line(it, 2) for it in items)
        return f"export const {name}: {ts_type}[] = [\n  {body},\n]"

    out = []
    out.append('import type { Patient, Appointment, Doctor, Task, FaceMatchAlert } from "./types"\n')
    out.append(render_list("mockPatients", "Patient", patients))
    out.append("")
    out.append(render_list("mockDoctors", "Doctor", doctors))
    out.append("")
    out.append(render_list("mockAppointments", "Appointment", appointments))
    out.append("")
    out.append(render_list("mockTasks", "Task", tasks))
    out.append("")
    out.append(f"export const mockFaceMatchAlert: FaceMatchAlert = {ts_line(face_alert, 0)}")
    out.append("")
    return "\n".join(out)


# ---------- CLI ----------

def main():
    parser = argparse.ArgumentParser(description="Mock data tool: shift dates or generate fresh mock data.")
    sub = parser.add_subparsers(dest="mode", required=True)

    sh = sub.add_parser("shift", help="Shift dates forward by N days in a mock-data.ts file")
    sh.add_argument("--input", required=True, help="Path to input mock-data.ts")
    sh.add_argument("--output", required=True, help="Path to write modified file")
    sh.add_argument("--days", type=int, required=True, help="Days to shift (negative allowed)")
    sh.add_argument("--status", default=None,
                    help='Only shift appointments with this status (e.g. "booked"). '
                         "Omit to shift every date field in the file.")

    gn = sub.add_parser("generate", help="Generate a fresh mock-data.ts with random data")
    gn.add_argument("--output", required=True)
    gn.add_argument("--patients", type=int, default=10)
    gn.add_argument("--appointments", type=int, default=25)
    gn.add_argument("--seed", type=int, default=42)
    gn.add_argument("--base-date", default="2026-04-10",
                    help="Base date (YYYY-MM-DD) for generated dates. Default: 2026-04-10")

    args = parser.parse_args()

    if args.mode == "shift":
        src = Path(args.input).read_text()
        out = shift_dates(src, args.days, args.status)
        Path(args.output).write_text(out)
        scope = f'status="{args.status}"' if args.status else "all dates"
        print(f"Shifted {scope} by {args.days} day(s) → {args.output}")

    elif args.mode == "generate":
        base = datetime.strptime(args.base_date, "%Y-%m-%d").date()
        out = generate(args.patients, args.appointments, base, args.seed)
        Path(args.output).write_text(out)
        print(f"Generated {args.patients} patients, {args.appointments} appointments → {args.output}")


if __name__ == "__main__":
    main()
