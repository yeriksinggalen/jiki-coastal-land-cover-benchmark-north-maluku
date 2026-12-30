# CoastalLab | Public-safe coastal land-cover mapping feasibility

This static website presents the research feasibility context for North Maluku, an openly licensed interactive district atlas and QGIS regional map, three native VOSviewer selected-corpus visualizations and public DOI metadata. No author identity files, private pilot locations or images, raw/derived restricted geography, labels or reviewer data, protected publisher PDFs, unpublished classification outputs, trained model, or accuracy results are included. Generic Gemini concept illustrations are explicitly not study observations.

## GitHub Pages
This directory is a public-safe, isolated static tree. Pages serves the root of the main branch. The portal reports observed data screening and masking feasibility; it does not report thematic classification or classifier accuracy.

For the static source, open index.html. Core figures, bibliographic data, administrative geometry and Leaflet code are local. The atlas requests the standard OpenStreetMap basemap during ordinary visible use; the Google satellite link opens the official Google Maps service.

The interactive study-scope feature distinguishes the five actual sampling groups (seven districts/cities) from the other three administrative context areas. Group counts are observed aggregates; the 2 km landward and 200 m nearshore strips are an indicative representation derived exclusively from the open ADM2 terrestrial geometry, not the exact private BIG-derived analytical mask. To reproduce the open scope layer, run `python scripts/build-study-scope.py` with Shapely 2.x and pyproj installed; it does not consume private research geometry or sample records. See ASSET_PROVENANCE.md for license and derivation.


## Public evidence compendium

[Preview and freely download the public appendix PDF](appendix/public-evidence-compendium.pdf). It maps appendix categories to public source-derived outputs; the original confidential reviewer files and protected third-party evidence are excluded.
