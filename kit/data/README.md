# Data files

- `un_members.json` – quiz pool: the 193 UN member states as Natural Earth 50m names (Tuvalu has no shape in the map data yet).
- `earth-topology.png` – global elevation map (2048×1024, grayscale), taken from the `three-globe` npm package (MIT),
  `example/img/earth-topology.png`. It is derived from NASA imagery, which is in the public domain.
- `relief_2048x1024.u8` – hillshade built from it (raw 8-bit, 128 = flat; light from the north-west, polar ice calmed).
  Rebuild with the Python snippet in the commit "New look" if the elevation source changes.
