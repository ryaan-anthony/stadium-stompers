#!/bin/bash
# Installs the APK on a running emulator, drives for a moment, and saves screenshots to shots/.
set -u; P=com.stadiumstompers.game; mkdir -p shots
report() { # small copies of the pictures, readable straight from the log
  adb logcat -d > shots/logcat.txt; grep -E "AndroidRuntime|chromium|DEBUG  |libc  |am_crash|ActivityManager.*(ANR|Killing|died|crash)|lowmemory|WebView|$P" shots/logcat.txt | grep -vE "SurfaceFlinger|VRI|InputDispatcher" | cut -c1-240 | tail -${1:-15}
  python3 -c "
import base64,glob,io
from PIL import Image
for f in sorted(glob.glob('shots/*.png')):
    i=Image.open(f).convert('RGB');i.thumbnail((420,420));b=io.BytesIO();i.save(b,'JPEG',quality=50);print('PICTURE',f,base64.b64encode(b.getvalue()).decode())"; }
fail() { echo "FAIL: $1"; report 90; exit 1; }
alive() { adb shell pidof $P >/dev/null && echo "running after $1" || fail "the app stopped after $1"; }
snap() { adb exec-out screencap -p > shots/$1.png; }
start() { adb shell am start -W -n $P/.MainActivity; }
ready() { for i in $(seq 1 24); do sleep 8; snap $1; python3 tools/check_shots.py ready $1 && return; done; fail "still loading after 3 minutes"; }
adb install -r StadiumStompers.apk || exit 1
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell settings put system accelerometer_rotation 0
# A new emulator updates Google Play services while the test runs, and Android then closes every app that shows
# a WebView, because WebView borrows fonts from it. Turn it off, so that a stop in this test is the game's own.
adb shell settings put global heads_up_notifications_enabled 0
adb shell pm disable-user --user 0 com.google.android.gms
adb logcat -c; start; ready 1-menu; alive launch
read -r W H < <(python3 -c "from PIL import Image; print(*Image.open('shots/1-menu.png').size)")
D=$(adb shell wm density | tail -1 | grep -oE '[0-9]+' | tail -1); echo "screen $W x $H, density $D"
read -r X Y < <(python3 tools/check_shots.py button 1-menu); echo "start button at $X,$Y"
for i in 1 2 3 4 5; do # a slow virtual device can drop a tap, so try again until the menu is gone
  adb shell input swipe $X $Y $X $Y 150; sleep 15; snap 2-round; python3 tools/check_shots.py gone 2-round && break; [ $i = 5 ] && fail "the start button did nothing"
done; alive start
# hold the middle of the steering pad, which sits low in the middle of the screen
PY=$((H - 114 * D / 160)); [ $W -gt $H ] && PY=$((H - 80 * D / 160))
adb shell input swipe $((W/2)) $PY $((W/2)) $PY 25000 & sleep 20; snap 3-driving; wait; alive driving
adb shell input keyevent BACK; sleep 3
adb shell dumpsys activity activities | grep -m1 -i resumed | grep -q $P || fail "one Back press left the game"
adb shell input keyevent HOME; sleep 3; start; sleep 15; snap 4-resumed; alive resume
report
PID=$(adb shell pidof $P | tr -d '\r')
if grep -E "^[0-9-]+ [0-9:.]+ +$PID " shots/logcat.txt | grep -E "FATAL EXCEPTION|Uncaught|Sound missing|Failed to load" || grep -A1 "FATAL EXCEPTION" shots/logcat.txt | grep "Process: $P"; then fail "error in the game"; fi
python3 tools/check_shots.py
