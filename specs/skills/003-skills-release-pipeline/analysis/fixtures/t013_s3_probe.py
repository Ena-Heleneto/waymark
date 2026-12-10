"""用环回 S3 应答核对实际 AWS CLI v2 的上传前置信号。"""

import json
import os
import subprocess
import sys
import time
from contextlib import suppress
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

BUCKET = "foundry-upload-probe"
KEY = "release.json"
ETAG = '"fixture-v1"'
OBJECT = b"[]\n"


class S3Handler(BaseHTTPRequestHandler):
    """按当前用例应答并记录收到的条件头及请求原字节。"""

    protocol_version = "HTTP/1.1"

    def log_message(self, _format, *_args):
        """探针只输出各用例的结果。"""

    def do_GET(self):
        self.respond()

    def do_PUT(self):
        self.respond()

    def respond(self):
        status, error, delay = self.server.response
        request_body = self.rfile.read(int(self.headers.get("Content-Length", "0")))
        self.server.requests.append(
            (self.command, self.path, self.headers.get("If-Match"), self.headers.get("If-None-Match"), request_body)
        )
        time.sleep(delay)
        body = OBJECT if self.command == "GET" else b""
        if error:
            body = f"<Error><Code>{error}</Code><Message>controlled response</Message></Error>".encode()

        with suppress(BrokenPipeError, ConnectionResetError):
            self.send_response(status)
            self.send_header("Content-Type", "application/xml" if error else "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Connection", "close")
            if not error:
                self.send_header("ETag", ETAG)
            self.end_headers()
            self.wfile.write(body)


def verify(server, aws, directory, label, method, status, *, error=None, condition=None, delay=0):
    """调用真实 CLI 并核对客户端信号及服务端请求。"""

    server.response = (status, error, delay)
    server.requests = []
    command = [
        aws, "--no-sign-request", "--no-cli-pager", "--region", "auto",
        "--endpoint-url", f"http://127.0.0.1:{server.server_port}",
        "--cli-connect-timeout", "1", "--cli-read-timeout", "1", "--output", "json",
        "s3api", {"GET": "get-object", "PUT": "put-object"}[method],
        "--bucket", BUCKET, "--key", KEY,
    ]
    target = directory / "download.json"
    target.unlink(missing_ok=True)
    if method == "GET":
        command.extend(["--query", "ETag", str(target)])
    else:
        command.extend(["--body", str(directory / "upload.json"), *condition])

    result = subprocess.run(
        command, capture_output=True, text=True, check=False, timeout=15,
        env={
            "PATH": os.environ.get("PATH", os.defpath),
            "AWS_CONFIG_FILE": os.devnull,
            "AWS_SHARED_CREDENTIALS_FILE": os.devnull,
            "AWS_CLI_ERROR_FORMAT": "legacy",
            "AWS_EC2_METADATA_DISABLED": "true",
            "AWS_MAX_ATTEMPTS": "1",
            "AWS_RETRY_MODE": "standard",
        },
    )
    stderr = result.stderr.strip()
    if delay:
        assert result.returncode == 255, (label, result.returncode, stderr)
        assert "Read timeout on endpoint URL" in stderr, (label, stderr)
    elif error:
        assert result.returncode == 254, (label, result.returncode, stderr)
        assert f"({error})" in stderr, (label, stderr)
    else:
        assert result.returncode == 0, (label, result.returncode, stderr)
        data = json.loads(result.stdout)
        assert (data if method == "GET" else data["ETag"]) == ETAG, (label, data)

    match = condition[1] if condition and condition[0] == "--if-match" else None
    none_match = condition[1] if condition and condition[0] == "--if-none-match" else None
    body = OBJECT if method == "PUT" else b""
    assert server.requests == [(method, f"/{BUCKET}/{KEY}", match, none_match, body)], (label, server.requests)
    if method == "GET":
        downloaded = target.read_bytes() if target.exists() else None
        expected_download = OBJECT if result.returncode == 0 else None
        assert downloaded == expected_download, label
    signal = stderr.splitlines()[0] if stderr else f"ETag {ETAG}"
    print(f"{label} | exit={result.returncode} | requests={len(server.requests)} | {signal}", flush=True)


def main(aws):
    """复跑明确缺失、条件写入、条件冲突和超时的隔离用例。"""

    create = ("--if-none-match", "*")
    update = ("--if-match", ETAG)
    stale = ("--if-match", '"stale-etag"')

    with TemporaryDirectory(prefix="foundry-t013-") as scratch, ThreadingHTTPServer(("127.0.0.1", 0), S3Handler) as server:
        directory = Path(scratch)
        (directory / "upload.json").write_bytes(OBJECT)
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            verify(server, aws, directory, "GET existing", "GET", 200)
            verify(server, aws, directory, "GET missing key", "GET", 404, error="NoSuchKey")
            verify(server, aws, directory, "GET missing bucket", "GET", 404, error="NoSuchBucket")
            verify(server, aws, directory, "GET access denied", "GET", 403, error="AccessDenied")
            verify(server, aws, directory, "PUT create", "PUT", 200, condition=create)
            verify(server, aws, directory, "PUT update", "PUT", 200, condition=update)
            verify(server, aws, directory, "PUT precondition failed", "PUT", 412, error="PreconditionFailed", condition=stale)
            verify(server, aws, directory, "PUT concurrent conflict", "PUT", 409, error="ConditionalRequestConflict", condition=create)
            verify(server, aws, directory, "GET timeout", "GET", 200, delay=2)
            verify(server, aws, directory, "PUT timeout", "PUT", 200, condition=update, delay=2)
        finally:
            server.shutdown()
            thread.join()


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "aws")
