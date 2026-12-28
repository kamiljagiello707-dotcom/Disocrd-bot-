o=$1; k=$o/kl; set -e
g() { ffmpeg -v error -y -framerate 20 -i $k/$1%03d.png -filter_complex "[0:v]$2,split[a][b];[a]palettegen=max_colors=$4:stats_mode=${6:-diff}$5[p];[b][p]paletteuse=dither=${7:-bayer:bayer_scale=4}:diff_mode=rectangle" -loop 0 $3; }
g l "null" $o/logo/logo-animowane.gif 256 "" &
g l "scale=256:256:flags=lanczos" $o/logo/logo-animowane-lekkie.gif 200 "" &
g s "null" $o/serwer/baner-serwera-animowany.gif 256 "" &
ffmpeg -v error -y -framerate 20 -i $k/e%03d.png -filter_complex "[0:v]fps=12,scale=128:128:flags=lanczos,split[a][b];[a]palettegen=max_colors=56:reserve_transparent=1[p];[b][p]paletteuse=dither=none:alpha_threshold=140" -loop 0 $o/logo/emotka-animowana.gif &
wait; ls -la $o/logo $o/serwer | awk '{print $5,$9}'
