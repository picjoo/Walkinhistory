# Enghelab Street virtual tour
Visitor page: `index.html`. Admin page: `admin.html`. Landmark details: `place.html`.

## Put it online
1. Create a public repository and upload all these files to its root.
2. Settings > Pages > Deploy from a branch > `main`, `/ (root)`.

## Publish from the admin page
Create a fine-grained token (GitHub Settings > Developer settings) limited to **this repository only**,
with **Contents: Read and write** and an expiry date. Paste it into the admin page. It is not saved.
Anyone can open `admin.html`, but only a token holder can change the live tour. Never commit the token.

## Test on your computer
`python -m http.server` then open http://localhost:8000

Map: Leaflet with OpenStreetMap tiles (follow the OSM tile usage policy). Use only photos and map images you have the right to share.
