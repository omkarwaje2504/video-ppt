# Brand Planner

Pharma brand plans, shown slide by slide like the PowerPoint. **Open in 3D** swaps the product picture for a 3D model; drag left or right to turn it. The first project is **GlyreeBrandPlan**: eight personalised products for Glyree-SM and Glyree-M.

## Start

```bash
npm install
npm run dev
```

Open http://localhost:3040

## What is inside

| Folder | Contents |
|---|---|
| `src/app` | Home page and plan page |
| `src/data` | Projects, slides, and which picture opens which 3D model |
| `src/three` | 3D viewer, materials and products |
| `public/glyree` | Slide pictures, 3D models, artwork and thumbnails |
| `models` | Scripts that build the 3D models and artwork |
| `tools` | Scripts that compare the products with the PPT and test the site |

When the PowerPoint file changes, run `python models/glyree/build_slides.py`, then `python tools/fit.py <tmpDir>` with the site running.

Rebuilding the models also needs Sculta and the Glyree design folder, which are not in this repository. Running the site does not.
