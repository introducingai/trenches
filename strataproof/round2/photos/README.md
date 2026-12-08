# Photographic references

These three camera photographs are credited individually and marked **Public Domain** by the U.S. Geological Survey. The accession pages, original-download URLs, source file hashes, crop bounds and output hashes are in `manifest.json`. The larger JPEGs illustrate the source material; the research reader must reconstruct the specific RGB8 derivatives below. The pixel oracle has three bytes per pixel, ordered red, green and blue, from the top-left across each row.

| Source photograph | Photographer | Benchmark raster |
| --- | --- | --- |
| [Channel Islands coast](https://www.usgs.gov/media/images/aerial-view-channel-islands) | Laney White, USGS | 96 × 72 |
| [Folded Brallier Formation](https://www.usgs.gov/media/images/folded-sandstone-siltstone-and-shale-brallier-formation) | Daniel H. Doctor, USGS | 96 × 60 |
| [Eroded foredune](https://www.usgs.gov/media/images/layers-exposed-erosion) | Thomas Stritch, via USGS | 96 × 64 |

A photograph can have many legitimate encodings. This corpus checks the exact pixels of a declared derivative. A matching digest does not establish who made the source photograph or owns a print right.

Run `python3 photos/verify_photos.py` from the kit root with Pillow installed to verify each lossless PNG against its raw RGB bytes offline. Add `--from-usgs` to fetch the three full source files and replay the documented crop and resampling. If the archival files are available locally, use `--originals DIR` with the three files named `<id>.source`. The source-file check performs no writes.
