@echo off
cd /d "%~dp0"
echo 大家来抢钱 - 网页复刻版
echo http://127.0.0.1:8899/
start "" "http://127.0.0.1:8899/"
py -3 -m http.server 8899 --bind 127.0.0.1
