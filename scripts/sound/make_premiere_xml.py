"""Writes V49_v4_SOUND.xml (from the Oregon/Jlew/AND1 generator) (FCP7 xmeml) from placement_plan.json, for import in Premiere Pro.
Used because the Higgsfield bridge's pr_* tools were not available in this session (2026-11-07).
V1 = render video, A1 = render audio (voice, 0 dB, untouched), A3 = music, A5-A16 = SFX/beds as planned.
Levels go in each clip's Audio Levels filter (linear gain). Fades for music + beds are audio cross-fade transitions at the
clip head/tail (track time, so nothing depends on how keyframe times are read). Short SFX keep no fades, as on Oregon.
Usage: python make_premiere_xml.py
"""
import json, os, subprocess, urllib.parse
from xml.sax.saxutils import escape

JOB = os.path.dirname(os.path.abspath(__file__))
RENDER = r"E:/Ai editing/editing/viking vs 49ers/raw.mp4"   # V1 = RAW video placeholder (DL comp goes on V2), A1 = RAW voice 0 dB
FPS, W, H, NFR, NTRK = 30, 1080, 1920, 4604, 16
SEQ = os.environ.get("SEQ", "V49_v4_SOUND")

plan = json.load(open(os.path.join(JOB, "placement_plan.json"), encoding="utf8"))


def probe(f):
    o = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate,channels:format=duration",
                        "-of", "json", f], capture_output=True, text=True).stdout
    j = json.loads(o)
    return int(j["streams"][0]["sample_rate"]), int(j["streams"][0]["channels"]), float(j["format"]["duration"])


def url(p):
    # Premiere's XML import fails ("File Import Failure") on %2C / %26: encode spaces only, XML-escape '&'.
    return "file://localhost/" + escape(p.replace("\\", "/").replace(" ", "%20"))


def rate():
    return "<rate><timebase>%d</timebase><ntsc>FALSE</ntsc></rate>" % FPS


files, fid = {}, {}
for p in plan:
    files.setdefault(p["file"].replace("\\", "/"), None)
for i, f in enumerate(files, 1):
    files[f] = probe(f)
    fid[f] = "file-%d" % (i + 1)
written = set()


def file_el(f, video=False):
    k = fid.get(f, "file-1")
    if k in written:
        return '<file id="%s"/>' % k
    written.add(k)
    if video:
        sr, ch, dur = 44100, 2, NFR / FPS
        media = ("<video><samplecharacteristics>%s<width>%d</width><height>%d</height></samplecharacteristics></video>" % (rate(), W, H) +
                 "<audio><samplecharacteristics><depth>16</depth><samplerate>%d</samplerate></samplecharacteristics><channelcount>%d</channelcount></audio>" % (sr, ch))
    else:
        sr, ch, dur = files[f]
        media = "<audio><samplecharacteristics><depth>16</depth><samplerate>%d</samplerate></samplecharacteristics><channelcount>%d</channelcount></audio>" % (sr, ch)
    return ('<file id="%s"><name>%s</name><pathurl>%s</pathurl>%s<duration>%d</duration><media>%s</media></file>'
            % (k, escape(os.path.basename(f)), url(f), rate(), int(dur * FPS), media))


def levels(db):
    return ("<filter><effect><name>Audio Levels</name><effectid>audiolevels</effectid><effectcategory>audiolevels</effectcategory>"
            "<effecttype>audiolevels</effecttype><mediatype>audio</mediatype><parameter><parameterid>level</parameterid><name>Level</name>"
            "<valuemin>0</valuemin><valuemax>3.98109</valuemax><value>%.6f</value></parameter></effect></filter>" % (10 ** (db / 20.0)))


def fade(start, end, align):
    return ("<transitionitem>%s<start>%d</start><end>%d</end><alignment>%s</alignment><effect><name>Cross Fade (+3dB)</name>"
            "<effectid>KGAudioTransCrossFade3dB</effectid><effectcategory>audiotransition</effectcategory><effecttype>transition</effecttype>"
            "<mediatype>audio</mediatype></effect></transitionitem>" % (rate(), start, end, align))


tracks = {t: [] for t in range(1, NTRK + 1)}
# A1 voice = the render's own audio, linked to V1
tracks[1].append('<clipitem id="clip-a1"><name>raw.mp4</name><duration>%d</duration>%s<start>0</start><end>%d</end><in>0</in><out>%d</out>'
                 '%s<sourcetrack><mediatype>audio</mediatype><trackindex>1</trackindex></sourcetrack>'
                 '<link><linkclipref>clip-v1</linkclipref><mediatype>video</mediatype><trackindex>1</trackindex><clipindex>1</clipindex></link>'
                 '<link><linkclipref>clip-a1</linkclipref><mediatype>audio</mediatype><trackindex>1</trackindex><clipindex>1</clipindex></link></clipitem>'
                 % (NFR, rate(), NFR, NFR, '<file id="file-1"/>'))
check = []
for n, p in enumerate(sorted(plan, key=lambda p: (p["track"], p["at"])), 1):
    f = p["file"].replace("\\", "/")
    st = int(round(p["at"] * FPS))
    ln = max(1, int(round((p["out"] - p["in"]) * FPS)))
    i0 = int(round(p["in"] * FPS))
    en = min(st + ln, NFR)
    items = tracks[p["track"]]
    long = p["cue_id"].startswith(("BED", "MUS"))
    if long:
        fi, fo = max(1, int(round(p["fade_in"] * FPS))), max(1, int(round(p["fade_out"] * FPS)))
        items.append(fade(st, st + fi, "start"))
    items.append('<clipitem id="%s"><name>%s</name><duration>%d</duration>%s<start>%d</start><end>%d</end><in>%d</in><out>%d</out>%s'
                 '<sourcetrack><mediatype>audio</mediatype><trackindex>1</trackindex></sourcetrack>%s<comments><mastercomment1>%s</mastercomment1></comments></clipitem>'
                 % (p["cue_id"], escape(os.path.basename(f)), int(files[f][2] * FPS), rate(), st, en, i0, i0 + (en - st), file_el(f), levels(p["db"]),
                    escape(p["cue_id"] + " " + p["event"])))
    if long:
        items.append(fade(en - fo, en, "end"))
    check.append((p["cue_id"], p["track"], st, en, i0, p["db"]))

vid = ('<clipitem id="clip-v1"><name>raw.mp4</name><duration>%d</duration>%s<start>0</start><end>%d</end><in>0</in><out>%d</out>%s'
       '<link><linkclipref>clip-v1</linkclipref><mediatype>video</mediatype><trackindex>1</trackindex><clipindex>1</clipindex></link>'
       '<link><linkclipref>clip-a1</linkclipref><mediatype>audio</mediatype><trackindex>1</trackindex><clipindex>1</clipindex></link></clipitem>'
       % (NFR, rate(), NFR, NFR, file_el(RENDER, video=True)))

out = ['<?xml version="1.0" encoding="UTF-8"?>', "<!DOCTYPE xmeml>", '<xmeml version="4"><sequence id="seq-1">',
       "<name>%s</name><duration>%d</duration>%s" % (SEQ, NFR, rate()),
       "<timecode>%s<string>00:00:00:00</string><frame>0</frame><displayformat>NDF</displayformat></timecode>" % rate(),
       "<media><video><format><samplecharacteristics>%s<width>%d</width><height>%d</height><pixelaspectratio>square</pixelaspectratio>"
       "<fielddominance>none</fielddominance></samplecharacteristics></format><track>%s</track></video>" % (rate(), W, H, vid),
       "<audio><format><samplecharacteristics><depth>16</depth><samplerate>48000</samplerate></samplecharacteristics></format>"
       "<outputs><group><index>1</index><numchannels>2</numchannels><downmix>0</downmix><channel><index>1</index></channel><channel><index>2</index></channel></group></outputs>"]
for t in range(1, NTRK + 1):
    out.append("<track>%s<outputchannelindex>1</outputchannelindex></track>" % "".join(tracks[t]))
out.append("</audio></media></sequence></xmeml>")
dst = os.path.join(JOB, SEQ + ".xml")
open(dst, "w", encoding="utf8").write("\n".join(out))
json.dump(check, open(os.path.join(JOB, "xml_check.json"), "w"), indent=0)
print("wrote", dst, "clips", len(check), "tracks used", sorted({c[1] for c in check}))
