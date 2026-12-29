"""Synthetic read-only lab API. Runs on the API VMs, behind the internal LB."""
import json
import os
import socket
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from contextlib import closing


def latest():
    import psycopg2
    params = urlencode({"api-version": "2018-02-01", "client_id": os.environ["CLIENT_ID"],
                        "resource": "https://ossrdbms-aad.database.windows.net"})
    request = Request("http://169.254.169.254/metadata/identity/oauth2/token?" + params,
                      headers={"Metadata": "true"})
    with urlopen(request, timeout=3) as response:
        token = json.load(response)["access_token"]
    with closing(psycopg2.connect(host=os.environ["DB_HOST"], dbname="postgres",
                 user=os.environ["DB_USER"], password=token, connect_timeout=5,
                 sslmode="verify-full", sslrootcert="/etc/ssl/certs/ca-certificates.crt")) as db:
        with db.cursor() as cur:
            cur.execute("SELECT rpm, sampled_at FROM telemetry.readings ORDER BY sampled_at DESC LIMIT 1")
            row = cur.fetchone()
            if not row:
                raise LookupError("no fixture")
            return {"rpm": row[0], "sampled_at": row[1].isoformat(), "node": socket.gethostname()}


def route(path, read=latest):
    if path == "/health":
        return 200, {"process": "ready"}
    if path != "/api":
        return 404, {"error": "unknown path"}
    try:
        return 200, read()
    except Exception as exc:
        print("Dependency failure", type(exc).__name__, flush=True)
        return 503, {"error": "reading unavailable"}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        status, data = route(self.path)
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8080), Handler).serve_forever()
