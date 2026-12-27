#!/usr/bin/env python3
"""app/（正式版）を配信する開発用サーバー。

python -m http.server だとブラウザが JS をキャッシュしてしまい、
直したのに古いままで動く。ここでは毎回読み直させる。

    python devserver.py [ポート番号] [フォルダ]   （既定 8788 app）
    python devserver.py 8789 game                 体験版（tools/build-trial.py で作ったもの）
"""
import functools
import http.server
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent


class Handler(http.server.SimpleHTTPRequestHandler):
    # HTTP/1.0 のままだと画像を続けて取りに行ったとき接続が切られることがある
    protocol_version = "HTTP/1.1"

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):      # 404 だけ出す
        if args and str(args[1]) != "200":
            super().log_message(fmt, *args)


class Server(http.server.ThreadingHTTPServer):
    # 既定の5だと、部品（JS）を一度に読みに来たとき接続を断ってしまい、画面が真っ暗のまま止まることがある
    request_queue_size = 128


def main() -> None:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8788
    ROOT = HERE / (sys.argv[2] if len(sys.argv) > 2 else "app")
    handler = functools.partial(Handler, directory=str(ROOT))
    with Server(("127.0.0.1", port), handler) as httpd:
        print(f"http://localhost:{port}/  ({ROOT})")
        httpd.serve_forever()


if __name__ == "__main__":
    main()
