"""Locate an ffmpeg binary: $FFMPEG, then imageio-ffmpeg, then PATH."""
import os
import shutil


def ffmpeg_path():
    env = os.environ.get("FFMPEG")
    if env and os.path.exists(env):
        return env
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        pass
    found = shutil.which("ffmpeg")
    if found:
        return found
    raise SystemExit("ffmpeg not found: pip install imageio-ffmpeg (in a venv) or set FFMPEG")
