#!/usr/bin/env python3
"""game/ を配信する開発用サーバー。

python -m http.server だとブラウザが JS をキャッシュしてしまい、
直したのに古いままで動く。ここでは毎回読み直させる。

    python devserver.py [ポート番号]      （既定 8788）
"""
import functools
import http.server
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent / "game"


class Handler(http.server.SimpleHTTPRequestHandler):
    # HTTP/1.0 のままだと画像を続けて取りに行ったとき接続が切られることがある
    protocol_version = "HTTP/1.1"

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):      # 404 だけ出す
        if args and str(args[1]) != "200":
            super().log_message(fmt, *args)


def main() -> None:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8788
    handler = functools.partial(Handler, directory=str(ROOT))
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as httpd:
        print(f"http://localhost:{port}/  ({ROOT})")
        httpd.serve_forever()


if __name__ == "__main__":
    main()
