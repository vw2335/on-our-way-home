"""Build the self-contained playtest without external network requests."""
import base64, json, re, sys
from pathlib import Path
root = Path(__file__).resolve().parent
site = root / "dist"
target = Path(sys.argv[1]) if len(sys.argv)>1 else root/"On Our Way Home - Playtest 9.html"
def data(file, mime):
    return "data:audio/"+mime+";base64,"+base64.b64encode(file.read_bytes()).decode("ascii")
def script(match):
    path = site / match[1]
    code = path.read_text()
    if path.name == "hand-model.js":
        vendor = site / "vendor" / "mediapipe"
        # These packages also load as local classic scripts in the folder
        # version. Keep the compressed bytes untouched until camera opt-in.
        packs = {}
        for name in ("core","simd","portable"):
            payload = (vendor/(name+".js")).read_text().split("."+name+"=",1)[1]
            packs[name] = json.loads(payload.rstrip(";\n"))
        assert "const bundled=null;" in code
        code = code.replace("const bundled=null;", "const bundled="+json.dumps(packs,separators=(",",":"))+";")
        notice = (vendor/"NOTICE.txt").read_text()+"\n"+(vendor/"LICENSE").read_text()
        code = "/*!\n"+notice.replace("*/","* /")+"\n*/\n"+code
    if path.name == "sound.js":
        track = data(site/"mesmerize.mp3","mpeg")
        # Keep the opening and the voices used during the walk. The ending
        # continues the score and has no additional recordings.
        names = ('lookUp','greenMan','oneHold','twoSqueezes','prewalk','followFish','watch','beat',
                 'beside','green','steps','wait','sidewalk','row','byDoor','here','shop')
        clips = {name:data(site/'voices'/(name+'.wav'),'wav') for name in names}
        code = code.replace("new Audio('voices/prewalk.wav')","new Audio(offlineClips['prewalk'])")
        code = code.replace("new Audio('mesmerize.mp3')","new Audio("+json.dumps(track)+")")
        code = code.replace("const voices=new Map();","const voices=new Map();\nconst offlineClips="+json.dumps(clips)+";")
        code = code.replace("fetch('voices/'+name+'.wav')","fetch(offlineClips[name])")
        assert 'fetch(offlineClips[name])' in code
    return "<script>\n"+code.replace("</script", r"<\/script")+"\n</script>"
html=(site/"index.html").read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:"<style>\n"+(site/m[1]).read_text()+"\n</style>",html)
html=re.sub(r'<script src="([^"]+)"></script>',script,html)
assert not re.search(r'<script src|<link rel="stylesheet"',html)
target.write_text(html)
print(target, target.stat().st_size)
