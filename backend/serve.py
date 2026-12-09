import os
from waitress import serve
from app import app


def main() -> None:
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "5000"))
    threads = int(os.environ.get("WAITRESS_THREADS", "8"))
    print(f"Starting CareerPilot production server (Waitress) on http://{host}:{port}")
    serve(app, host=host, port=port, threads=threads)


if __name__ == "__main__":
    main()
