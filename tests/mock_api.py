"""Local-only UI fixture: python3 tests/mock_api.py (127.0.0.1:8765)."""
import json
from datetime import UTC, datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from uuid import uuid4


def now():
    return datetime.now(UTC).isoformat()


locations = [
    dict(code="A1", name="右樓梯口", x=7.7, y=-7.2, yaw=0, floor="3F", description=None),
    dict(code="E1", name="左樓梯口", x=7, y=5.5, yaw=0, floor="3F", description=None),
    dict(code="F1", name="電機工程學系", x=-2.6, y=4.7, yaw=0, floor="3F", description=None),
]
tasks = []


def add_task(payload, state=None):
    task = dict(id=str(uuid4()), location_code="A1", task_type="navigation", quantity=1,
                status="in_progress" if state else "pending", created_at=now(), updated_at=now(),
                assigned_at=now() if state else None, completed_at=None, note=None,
                result_note=None, robot_id="R1" if state else None, cancel_requested_at=None,
                cancel_reason=None, progress_state=state, progress_message=None, warning=False,
                expected_slot=None, changed_slot=None, changed_slots=[], action_deadline=None,
                progress_event_id=None, progress_updated_at=None, power_bank_id=None,
                required_charge=None)
    task.update(payload)
    tasks.append(task)
    return task


for state in ["navigating", "queued_on_robot", "queued_on_robot", None]:
    add_task({}, state)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def send(self, body, status=200):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())

    def do_OPTIONS(self):
        self.send({})

    def do_GET(self):
        if self.path == "/api/v1/locations":
            self.send(locations)
        elif self.path == "/api/v1/robots/R1/status":
            claimed = [t for t in tasks if t["status"] == "in_progress"][:3]
            self.send(dict(id="R1", online=True, mode="navigation", battery=None,
                location_code="A1", x=7.7, y=-7.2, yaw=0, last_seen_at=now(),
                current_task_id=claimed[0]["id"] if claimed else None,
                claimed_task_ids=[t["id"] for t in claimed], slots=[
                    dict(slot=n, bank_id=f"PB-{n:02}" if n < 3 else None, enabled=True,
                         sensor_ok=True, status=state, charge=charge, voltage=5., current=.1,
                         updated_at=now())
                    for n, state, charge in [(1, "full", 100), (2, "low", None), (3, "empty", 0)]
                ]))
        elif self.path.startswith("/api/v1/admin/orders"):
            self.send(tasks)
        elif self.path.startswith("/api/v1/orders/"):
            task = next((t for t in tasks if t["id"] == self.path.split("/")[-1]), None)
            self.send(task, 200 if task else 404)
        else:
            self.send({"detail": "Not found"}, 404)

    def do_POST(self):
        payload = json.loads(self.rfile.read(int(self.headers.get("Content-Length", "0"))) or "{}")
        if self.path == "/api/v1/admin/login":
            self.send(dict(access_token="local-qa-only", token_type="bearer", expires_in=1800))
        elif self.path == "/api/v1/orders":
            self.send(add_task(payload), 201)
        elif self.path == "/qa/progress":
            task = tasks[-1]
            task.update(payload, updated_at=now(), progress_event_id=str(uuid4()), progress_updated_at=now())
            if "seconds" in payload:
                task["action_deadline"] = (datetime.now(UTC) + timedelta(seconds=payload["seconds"])).isoformat()
            self.send(task)
        else:
            self.send({"detail": "Not found"}, 404)


ThreadingHTTPServer(("127.0.0.1", 8765), Handler).serve_forever()
