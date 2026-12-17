#!/usr/bin/env python3
"""Add a photo or a video to a project on the portfolio site.

Examples (run from the site folder):
  python3 tools/add_media.py misbar ~/Videos/descente.mp4 --start 12 --duration 10 \
      --en "Descent into cell 4" --fr "Descente dans la cellule 4" --ar "النزول في الخلية 4"
  python3 tools/add_media.py itri-space ~/Pictures/banc.jpg --en "New test stand"
  python3 tools/add_media.py ctc-dm --youtube dQw4w9WgXcQ --en "Full flight (YouTube)"
  python3 tools/add_media.py --list            # show project ids

Videos are cut, muted and compressed for the web (needs ffmpeg).
Photos are resized to 1400 px (needs ImageMagick `convert`).
Then publish with:  git add -A && git commit -m "Add media" && git push
"""
import argparse, json, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROJECTS = ROOT / "content" / "projects.json"
MEDIA = ROOT / "media"
VIDEO_EXT = {".mp4", ".mov", ".mkv", ".avi", ".webm", ".m4v"}


def slug(s):
    s = re.sub(r"[^A-Za-z0-9]+", "_", s).strip("_").lower()
    return s or "media"


def unique(stem, ext):
    p = MEDIA / f"{stem}{ext}"
    i = 2
    while p.exists():
        p = MEDIA / f"{stem}_{i}{ext}"
        i += 1
    return p


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit("Command failed:\n" + " ".join(cmd) + "\n" + r.stderr[-800:])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("project", nargs="?", help="project id, e.g. misbar")
    ap.add_argument("file", nargs="?", help="photo or video file")
    ap.add_argument("--youtube", help="YouTube video id instead of a file")
    ap.add_argument("--start", type=float, default=0, help="video: start second")
    ap.add_argument("--duration", type=float, default=12, help="video: length to take from the source, in seconds (default 12)")
    ap.add_argument("--speed", type=float, default=1, help="video: speed factor, e.g. 3 = three times faster")
    ap.add_argument("--width", type=int, default=1280, help="max width in px")
    ap.add_argument("--en", default="", help="caption in English")
    ap.add_argument("--fr", default="", help="caption in French")
    ap.add_argument("--ar", default="", help="caption in Arabic")
    ap.add_argument("--first", action="store_true", help="put it first in the gallery (videos first = project hero)")
    ap.add_argument("--cover", action="store_true", help="also use it as the project cover / preview")
    ap.add_argument("--list", action="store_true", help="list project ids")
    a = ap.parse_args()

    data = json.loads(PROJECTS.read_text(encoding="utf-8"))
    if a.list or not a.project:
        for p in data:
            print(f"{p['id']:<18} {p['title']['en']}  ({len(p['media'])} media)")
        return
    proj = next((p for p in data if p["id"] == a.project), None)
    if not proj:
        sys.exit(f"Unknown project '{a.project}'. Use --list.")

    caption = {k: v for k, v in (("en", a.en), ("fr", a.fr), ("ar", a.ar)) if v}
    MEDIA.mkdir(exist_ok=True)

    if a.youtube:
        item = {"type": "youtube", "id": a.youtube, "caption": caption}
    else:
        if not a.file:
            sys.exit("Give a file or --youtube ID.")
        src = Path(a.file).expanduser()
        if not src.exists():
            sys.exit(f"File not found: {src}")
        stem = f"{a.project}_{slug(src.stem)}"
        if src.suffix.lower() in VIDEO_EXT:
            if not shutil.which("ffmpeg"):
                sys.exit("ffmpeg is required for videos.")
            out = unique(stem, ".mp4")
            run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", str(a.start), "-t", str(a.duration), "-i", str(src), "-an",
                 "-vf", f"setpts=PTS/{a.speed},scale='min({a.width},iw)':-2:flags=lanczos,fps=30,format=yuv420p",
                 "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-movflags", "+faststart", str(out)])
            poster = out.with_suffix(".jpg")
            run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-ss", "1", "-i", str(out), "-frames:v", "1", "-q:v", "4", str(poster)])
            item = {"type": "video", "src": f"media/{out.name}", "poster": f"media/{poster.name}", "caption": caption}
            size = out.stat().st_size / 1e6
            print(f"Video saved: {out.name} ({size:.1f} MB)")
            if size > 15:
                print("  Warning: large file. Try a shorter --duration or a smaller --width.")
        else:
            out = unique(stem, ".jpg")
            if shutil.which("convert"):
                run(["convert", str(src) + "[0]", "-auto-orient", "-resize", "1400x1400>", "-quality", "80", "-strip", "-interlace", "Plane", str(out)])
            else:
                shutil.copy(src, out)
            item = {"type": "image", "src": f"media/{out.name}", "caption": caption}
            print(f"Photo saved: {out.name}")

    if a.first:
        proj["media"].insert(0, item)
    else:
        proj["media"].append(item)
    if a.cover and item["type"] != "youtube":
        proj["cover"] = item.get("poster", item["src"])
        if item["type"] == "video":
            proj["preview"] = item["src"]
    PROJECTS.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Added to '{a.project}' ({len(proj['media'])} media). Publish: git add -A && git commit -m 'Add media' && git push")


if __name__ == "__main__":
    main()
