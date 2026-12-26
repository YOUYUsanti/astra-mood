"""Mix a time-aligned voice recording with the score in an existing video."""
import argparse, subprocess, re
from pathlib import Path
DURATION=41.4
here=Path(__file__).resolve().parent
cli=argparse.ArgumentParser(description="Mix the Astra Mood short with a supplied recording. Requires FFmpeg.")
cli.add_argument('film',type=Path,help='41.4 second MP4 with the music and effects')
cli.add_argument('recording',type=Path,help='time-aligned Mandarin voice recording')
cli.add_argument('-o','--output',type=Path,default=Path('dubbed.mp4'))
args=cli.parse_args()
for f in [args.film,args.recording]:
    if not f.is_file():cli.error(f"Missing file: {f}")
    length=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(f.resolve())]))
    if f==args.film and abs(length-DURATION)>.08:cli.error('Expected the 41.4 s film.')
    if f==args.recording and length>DURATION+.04:cli.error('The recording would be cut off. Shorten or retime it first.')
stats=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(args.recording.resolve()),'-vn','-af','ebur128','-f','null','-'],stderr=subprocess.PIPE,check=True)
levels=re.findall(rb'I:\s*(-?[0-9.]+) LUFS',stats.stderr)
if not levels or float(levels[-1]) < -60:cli.error('The supplied recording is silent or too quiet to mix.')
gain=min(24,-17-float(levels[-1]))
graph=(
 f'[1:a]aresample=48000,highpass=f=65,volume={gain:.1f}dB,'
 'aformat=channel_layouts=stereo,apad=whole_dur=41.4,asplit=2[speak][key];'
 '[0:a]aresample=48000,volume=-7dB[bed];'
 '[bed][key]sidechaincompress=threshold=0.024:ratio=5:attack=14:release=260:knee=4[duck];'
 '[duck][speak]amix=inputs=2:duration=first:normalize=0,'
 'loudnorm=I=-16:TP=-1.8:LRA=8,aresample=48000[out]')
subprocess.run(['ffmpeg','-v','error','-n','-i',str(args.film.resolve()),'-i',str(args.recording.resolve()),
 '-i',str(here/'astra-zh.srt'),'-filter_complex',graph,'-map','0:v:0','-map','[out]','-map','2:s:0',
 '-map_metadata','-1','-c:v','copy','-c:a','aac','-b:a','192k','-c:s','mov_text','-metadata:s:s:0','language=zho',
 '-t',str(DURATION),'-movflags','+faststart',str(args.output.resolve())],check=True)
