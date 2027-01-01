# Homologation

A 3D car-building, racing and drifting game that runs in the browser. Pick a body, engine and parts on a budget, or save up for one of seven concept cars, then race, drift and set times on the World Records leaderboards.

The site is plain HTML, CSS and JavaScript, so there is nothing to build. To play it on your own computer, run this in the folder and open http://localhost:8000:

    python3 -m http.server 8000

It needs a browser with WebGL 2 and an internet connection (Three.js loads from jsDelivr). Progress is saved in the player's browser. World Records times and driver names are shared online through PubNub.

## Credits
- Photo textures and test lighting: Poly Haven (CC0)
- Snow003 texture: ambientCG (CC0)
- Tree shapes grown with ez-tree by Daniel Greenheck (MIT)
- Three.js (MIT)
- PubNub JavaScript SDK (leaderboard, loaded from jsDelivr)
- Archivo font (SIL Open Font License, see `assets/fonts/archivo-license.txt`)

## License
MIT, see [LICENSE](LICENSE). Third-party material listed under Credits keeps its own license.
