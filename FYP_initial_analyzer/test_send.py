#!/usr/bin/env python3
"""
test_send.py — Quick smoke test for the PE Analysis Pipeline.

Usage:
    python test_send.py <path-to-pe-file> [http://localhost:3002]

Sends the file base64-encoded to the /analyze endpoint and
pretty-prints the JSON response.
"""

import base64
import json
import sys

import requests


def main():
    if len(sys.argv) < 2:
        print("Usage: python test_send.py <pe_file> [server_url]")
        sys.exit(1)

    pe_path = sys.argv[1]
    server = sys.argv[2] if len(sys.argv) > 2 else "http://localhost:3002"

    # Read and encode the binary
    with open(pe_path, "rb") as f:
        raw = f.read()

    payload = {
        "binary_b64": base64.b64encode(raw).decode("ascii"),
        "filename": pe_path.split("\\")[-1].split("/")[-1],
    }

    print(f"[*] Sending {len(raw):,} bytes to {server}/analyze ...")
    resp = requests.post(f"{server}/analyze", json=payload, timeout=600)

    print(f"[*] HTTP {resp.status_code}")
    try:
        result = resp.json()
        print(json.dumps(result, indent=2))
    except Exception:
        print(resp.text)


if __name__ == "__main__":
    main()
