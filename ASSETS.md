# Asset provenance

- `public/images/yongming-liang-alps.jpg`: photograph supplied and selected by Yongming Liang for this website. Displayed in its original square composition. Personal metadata is removed; decoded pixels and the Display P3 color profile are preserved.
- `public/images/yongming-liang-suit.jpg`: blue-background suit portrait selected by Yongming Liang for the CV. The supplied square composition and decoded pixels are preserved; personal metadata is removed.
- `public/images/research-galaxy-igm-card.jpg`: cosmic-web visualization of intergalactic gas filaments and galaxies from the IllustrisTNG100 simulation (public outreach imagery; credit: IllustrisTNG Collaboration, https://www.tng-project.org/media/), cropped to 16:10 for the Research card banner.
- `public/images/research-galaxy-igm.jpg`: intergalactic H I transmission fluctuation versus Lyα-emitter overdensity across four Subaru/HSC deep fields at z ≈ 2.2 (Figure 10 from Liang et al. 2021, ApJ, 907, 3).
- `public/images/research-cosmic-himalayas.jpg`: Subaru Telescope / NAOJ June 2025 press-release composite of the Cosmic Himalayas (BOSSJ0210) showing Subaru/HSC imaging, large-scale galaxy overdensity, and the 11-quasar concentration from Liang et al. (2025, ApJ, 986, 60).
- `public/images/research-chef-survey.jpg`: 24-band filter transmission curves (GALEX far-ultraviolet through JCMT/SCUBA-2 850 μm) and representative z = 2.18 galaxy and quasar SEDs, rendered from Figure 2 of Liang et al. (2026, CHEF I, arXiv:2611.38140).
- `public/images/research-roman-highz-card.jpg`: NASA/STScI/Caltech-IPAC Nancy Grace Roman Space Telescope Wide Field Instrument commissioning image of the Abell 3128 galaxy cluster (public-domain NASA First Science Image, December 2026; https://science.nasa.gov/missions/roman-space-telescope/nasas-roman-reveals-cosmic-confetti-sprinkled-in-distant-galaxy-cluster/), cropped inside the detector mosaic to 16:10 for the Research card banner.
- `public/images/research-roman-highz.jpg`: UV absolute magnitude versus redshift for 561 Roman Lyman-break galaxy candidates across Abell 3128, EDF-N, and COSMOS compared with 939 literature galaxies and upcoming Roman survey depths, rendered from Figure 4 of Liang et al. (2026, arXiv:2612.29068).
- `public/images/research-roman-highz-z10.jpg`: multi-band Roman and Euclid cutouts, SED fits, redshift probability distributions, and Δχ² comparisons for the two z ≈ 10 candidate GN-z11 analogs (A3128-z10a and A3128-z10b), rendered from Figure 5 of Liang et al. (2026, arXiv:2612.29068).
- `public/images/research-roman-highz-overdensity.jpg`: projected z ≈ 6 galaxy overdensity contours and close-pair markers overlaid on Roman color mosaics of Abell 3128, COSMOS, and EDF-N, rendered from Figure 12 of Liang et al. (2026, arXiv:2612.29068).
- `public/favicon.svg`: geometric mark created for this website.
- `public/data/cosmic-web-*.bin`: derived from the public [Mini-Millennium galaxy catalogue](https://wwwmpa.mpa-garching.mpg.de/galform/agnpaper/). Credit: Virgo Consortium's Millennium simulation, computed at the Max Planck Society computing centre in Garching; galaxy modelling and public catalogue by Croton and collaborators. References: [Springel et al. (2005)](https://doi.org/10.1038/nature03597) and [Croton et al. (2006)](https://doi.org/10.1111/j.1365-2966.2005.09994.x). `public/data/cosmic-web.json` records the source URL, input/output checksums, binary format, and rendering interpretation. No simulation imagery is redistributed.
- Three.js and OrbitControls: MIT-licensed library. Its license is included in `public/licenses/three.txt`.

The portrait photographs are provided for display on this website; this repository does not grant a general reuse license for them. No original application CVs or presentation decks are included.

## Cosmic-web visualization

The catalogue contains 18,960 model galaxies at redshift zero in a periodic 62.5 Mpc/h box, with a magnitude-limited selection. The website preserves the three-dimensional positions and renders a softly bounded slab. Offline neighbourhood moments set the widths and directions of smooth ellipsoidal kernels; the browser projects these as Gaussian splats. No hand-drawn filaments or categorical gas/galaxy/quasar colours are used.

This is a decorative visualization of **galaxy tracers**, not a reconstruction of gas or dark-matter density, a hydrodynamical simulation, an observed map, or the COSMOS-Web survey. Kernel width, colour, opacity, cropping and display scale are visualization choices. The animation moves the view of one snapshot; it does not represent structure growth. The [Millennium density-slice gallery](https://wwwmpa.mpa-garching.mpg.de/galform/virgo/millennium/) and [IllustrisTNG media descriptions](https://www.tng-project.org/media/) informed the treatment of broad structures, voids and projection depth.

To reproduce the asset, download the documented ASCII archive and run:

```sh
python scripts/build-cosmic-field.py --source /path/to/croton_etal.ugriz.mini.ascii.tar.gz
```

The offline builder requires NumPy and SciPy. It checks the source checksum, computes periodic 16th-neighbour radii and regularized 32-neighbour covariance, and writes only quantized positions and smoothing moments. The source archive remains outside this repository. GitHub Pages builds use the precomputed asset and need no Python, simulation service, API key, or external data request. If regenerating it, remove any superseded binary after verifying the replacement; the filename includes its content hash.
