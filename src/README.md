# 3D source

`objects.js` holds the 3D models, `dossier.js` and `stories.js` the service scenes (large on the Services page, small on the homepage),
`paper.js` the printed sheets they share, and `scene.js` the homepage scene and the molecule.
The website loads the bundled file `../scene.js`, so rebuild it after a change here:

    npm install three@0.188.0 esbuild@0.28.2
    npx esbuild src/scene.js --bundle --minify --format=esm --outfile=scene.js
