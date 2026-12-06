import os
import uvicorn

if __name__ == "__main__":
    reload_mode = os.getenv("BRAVESPACE_RELOAD", "0") == "1"
    uvicorn.run("app.main:app", host="127.0.0.1", port=8001, reload=reload_mode)
