#!/usr/bin/env python3
"""Capture screenshots of the local web port through Chrome DevTools Protocol."""
import argparse
import base64
import json
import os
import subprocess
import sys
import time
import urllib.request

import websocket

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def wait_devtools(port, timeout=15):
    end = time.time() + timeout
    while time.time() < end:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/list", timeout=1) as r:
                data = json.load(r)
                if data:
                    return data
        except Exception:
            pass
        time.sleep(0.2)
    raise RuntimeError("DevTools did not start")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url")
    ap.add_argument("out")
    ap.add_argument("--width", type=int, default=1440)
    ap.add_argument("--height", type=int, default=900)
    ap.add_argument("--wait", type=float, default=2.0)
    ap.add_argument("--after", default="")
    ap.add_argument("--port", type=int, default=9337)
    args = ap.parse_args()

    profile = f"/tmp/cc-shot-{os.getpid()}"
    proc = subprocess.Popen([
        CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
        f"--remote-debugging-port={args.port}", f"--user-data-dir={profile}",
        f"--window-size={args.width},{args.height}", "about:blank",
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        pages = wait_devtools(args.port)
        page = next((p for p in pages if p.get("type") == "page"), pages[0])
        ws = websocket.create_connection(page["webSocketDebuggerUrl"], max_size=20 * 1024 * 1024)
        mid = 0

        def send(method, params=None, wait=True):
            nonlocal mid
            mid += 1
            msg = {"id": mid, "method": method}
            if params:
                msg["params"] = params
            ws.send(json.dumps(msg))
            if not wait:
                return None
            while True:
                raw = ws.recv()
                data = json.loads(raw)
                if data.get("id") == mid:
                    if "error" in data:
                        raise RuntimeError(data["error"])
                    return data.get("result")

        send("Page.enable")
        send("Runtime.enable")
        send("Emulation.setDeviceMetricsOverride", {
            "width": args.width, "height": args.height,
            "deviceScaleFactor": 1, "mobile": False,
        })
        send("Page.navigate", {"url": args.url})
        time.sleep(args.wait)
        if args.after:
            send("Runtime.evaluate", {"expression": args.after, "awaitPromise": False})
            time.sleep(args.wait)
        shot = send("Page.captureScreenshot", {"format": "png", "captureBeyondViewport": False})
        with open(args.out, "wb") as fh:
            fh.write(base64.b64decode(shot["data"]))
        print("wrote", args.out)
        ws.close()
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except Exception:
            proc.kill()


if __name__ == "__main__":
    main()
