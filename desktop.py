
from threading import Thread
import webview

from werkzeug.serving import make_server
from app import app

server = make_server("127.0.0.1", 5000, app)

thread = Thread(
    target=server.serve_forever,
    daemon=True
)
thread.start()

try:
    webview.create_window(
        "NovaAI - Personal Assistant",
        "http://127.0.0.1:5000",
        width=1100,
        height=750,
        min_size=(700, 500)
    )

    webview.start()

finally:
    server.shutdown()
