import functools
import http.server
import pathlib
import socketserver
import subprocess
import sys
import threading
import time
import urllib.request


ROOT = pathlib.Path(__file__).resolve().parents[1]
EDGE = pathlib.Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt: str, *args: object) -> None:
        return


def main() -> int:
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    with socketserver.TCPServer(("127.0.0.1", 0), handler) as httpd:
        thread = None
        try:
            port = httpd.server_address[1]
            thread = threading.Thread(target=httpd.serve_forever)
            thread.start()
            base_url = f"http://127.0.0.1:{port}/"

            index_status = urllib.request.urlopen(base_url, timeout=3).status
            main_js = urllib.request.urlopen(base_url + "src/main.js", timeout=3).read(64).decode("utf-8", "replace")
            css = urllib.request.urlopen(base_url + "src/styles.css", timeout=3).read(64).decode("utf-8", "replace")

            print(f"server={base_url}")
            print(f"index_status={index_status}")
            print(f"main_prefix={main_js[:32]!r}")
            print(f"css_prefix={css[:32]!r}")

            if not EDGE.exists():
                print("edge=missing")
                return 0

            stamp = str(int(time.time() * 1000))
            shots = [
                (ROOT / "screenshot-desktop.png", "1280,720", base_url + "?v=" + stamp),
                (ROOT / "screenshot-mobile.png", "390,844", base_url + "?v=" + stamp),
                (ROOT / "screenshot-play.png", "1280,720", base_url + "?play=1&v=" + stamp),
            ]
            for index, (path, size, url) in enumerate(shots):
                proc = subprocess.run(
                    [
                        str(EDGE),
                        "--headless",
                        "--disable-gpu",
                        f"--user-data-dir={ROOT / ('.tmp-edge-' + path.stem + '-' + stamp + '-' + str(index))}",
                        f"--screenshot={path}",
                        f"--window-size={size}",
                        url,
                    ],
                    timeout=20,
                    check=False,
                    capture_output=True,
                )
                if proc.returncode != 0:
                    stderr = (proc.stderr or b"")[:300].decode("utf-8", "replace")
                    print(f"{path.name}_edge_returncode={proc.returncode}")
                    print(f"{path.name}_edge_stderr={stderr!r}")
                print(f"{path.name}={path.exists()}:{path.stat().st_size if path.exists() else 0}")
        finally:
            httpd.shutdown()
            if thread:
                thread.join(timeout=5)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
