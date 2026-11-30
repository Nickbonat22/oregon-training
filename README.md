# Oregon 70.3 training dashboard

A static dashboard for the 33-week Oregon 70.3 plan. Open `index.html` directly or serve this directory.

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765. FTP and completion checkmarks are saved in this browser when storage is available. Zwift files use percentages of the FTP entered in Zwift. The dashboard FTP field is a wattage calculator.

The site has no build step. To use GitHub Pages later, push this repository to GitHub and choose `main` and `/ (root)` as the Pages source. Publishing makes the schedule and workout downloads available to site visitors. The repository contains planned training and workout files. Garmin history and the SQLite database live outside it.

The dashboard reads the calendar and workout index snapshot in `data.js`. After updating the source schedule or workouts, refresh that snapshot and the matching downloads together.
