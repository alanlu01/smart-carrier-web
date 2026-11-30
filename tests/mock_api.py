"""Local-only UI fixture: python3 tests/mock_api.py (127.0.0.1:8765)."""
import json
from datetime import UTC, datetime, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from os import environ
from time import sleep
from uuid import uuid4


def now():
    return datetime.now(UTC).isoformat()


locations = [
    dict(code="A1", name="右樓梯口", x=7.7, y=-7.2, yaw=0, floor="3F", description=None),
    dict(code="E1", name="左樓梯口", x=7.5, y=5.6, yaw=0, floor="3F", description=None),
    dict(code="F1", name="電機工程學系", x=-2.6, y=4.7, yaw=0, floor="3F", description=None),
]
tasks = []
requests = []
config = {"finalize_error": 0, "orders_offline": False, "order_stream": False}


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

    def stream_order(self, task):
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        previous = None
        try:
            while config["order_stream"] and not config["orders_offline"]:
                snapshot = dict(task)
                state = json.dumps(snapshot)
                event = f"data: {state}\n\n" if state != previous else "event: keepalive\ndata: {}\n\n"
                self.wfile.write(event.encode())
                if snapshot["status"] in {"done", "failed", "cancelled"}:
                    return
                previous = state
                sleep(0.25)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_GET(self):
        if self.path == "/qa/requests":
            self.send(requests)
        elif self.path == "/api/v1/locations":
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
        elif self.path.startswith("/api/v1/orders/") and self.path.endswith("/events"):
            task = next((t for t in tasks if t["id"] == self.path.split("/")[-2]), None)
            if task and config["order_stream"] and not config["orders_offline"]:
                self.stream_order(task)
            else:
                self.send({"detail": "Stream unavailable"}, 404)
        elif self.path.startswith("/api/v1/orders/"):
            if config["orders_offline"]:
                self.send({"detail": "Simulated hotspot outage"}, 503)
                return
            requests.append(dict(method="GET", path=self.path, at=now()))
            task = next((t for t in tasks if t["id"] == self.path.split("/")[-1]), None)
            self.send(task, 200 if task else 404)
        else:
            self.send({"detail": "Not found"}, 404)

    def do_POST(self):
        payload = json.loads(self.rfile.read(int(self.headers.get("Content-Length", "0"))) or "{}")
        requests.append(dict(method="POST", path=self.path, body=payload, at=now()))
        if self.path == "/qa/config":
            config.update(payload)
            self.send(config)
        elif self.path == "/qa/stuck":
            tasks[0].update(status="in_progress", cancel_requested_at=(datetime.now(UTC)-timedelta(seconds=61)).isoformat())
            self.send(tasks[0])
        elif self.path.startswith("/api/v1/admin/orders/"):
            task = next((t for t in tasks if t["id"] == self.path.split("/")[-2]), None)
            if not task or task["status"] not in ["pending", "in_progress"]:
                self.send({"detail": "Task already terminal"}, 409)
            elif self.path.endswith("/force-finalize"):
                code = config["finalize_error"]
                if code == -1:
                    self.connection.close()
                    return
                if code:
                    self.send({"detail": "Injected QA failure"}, code)
                elif payload.get("operator_confirmed_stopped") is not True:
                    self.send({"detail": "Operator confirmation required"}, 422)
                else:
                    # Deliberately retain stale progress to test frontend terminal guards.
                    task.update(status="cancelled", result_note=payload["reason"], progress_state="wrong_slot", warning=True, expected_slot=3, changed_slots=[1,2])
                    self.send(dict(ok=True, outcome="cancelled"))
            elif self.path.endswith("/force-cancel"):
                task.update(cancel_requested_at=now())
                self.send(dict(ok=True, outcome="cancellation_requested"))
            else:
                self.send({}, 404)
        elif self.path == "/api/v1/admin/login":
            self.send(dict(access_token="local-qa-only", token_type="bearer", expires_in=1800))
        elif self.path == "/api/v1/orders":
            self.send(add_task(payload), 201)
        elif self.path == "/qa/progress":
            task = tasks[-1]
            if "progress_state" in payload:
                task.update(action_ready=None, unverified_slots=None, progress_message=None)
            task.update(payload, updated_at=now(), progress_event_id=str(uuid4()), progress_updated_at=now())
            if "seconds" in payload:
                task["action_deadline"] = (datetime.now(UTC) + timedelta(seconds=payload["seconds"])).isoformat()
            self.send(task)
        else:
            self.send({"detail": "Not found"}, 404)


ThreadingHTTPServer(("127.0.0.1", int(environ.get("MOCK_API_PORT", "8765"))), Handler).serve_forever()
