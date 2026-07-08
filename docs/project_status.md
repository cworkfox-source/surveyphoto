# Project Overview

## Current Version
1.7.0 (2026-07-08)

## Project Goals
Provide a single-file, offline browser tool for arranging survey photos,
editing point numbers and notes, previewing print pages, and exporting through
the browser print/PDF workflow.

## Core Features
- Batch import JPG, PNG, and WebP photos.
- Drag-and-drop photo import with page-navigation prevention.
- Case name and survey date metadata for page headers and footers.
- Automatic point numbering from a base point number, with manual override and reset.
- Per-photo note editing, ordering, 90-degree rotation, single delete, and clear all.
- A4/A3 paper size, portrait/landscape orientation, and 2/4/6 photos per page.
- Photo display modes: original ratio and fill without cropping.
- Output quality modes: original, clear, and standard, backed by browser-local JPEG cache for converted modes.
- Live print preview with auto zoom, manual zoom slider, scroll, and drag-pan.
- Browser print/PDF export.
- CSV export.
- B90 assist-boundary text import/editing and appended report pages.
- Six-photo mock data for verification.

## Completed Features
- Clean rebuilt `index.html` single-file application.
- Print pagination avoids extra blank pages by using wrapper-level page breaks and a 1mm print-height buffer.
- Header/footer whitespace was reduced to maximize photo area.
- Case-name title is emphasized in the print header.
- Output quality conversion supports local JPEG cache cleanup.
- Fill mode no longer uses crop-style `cover`; it fills the frame without cutting photo content.
- Preview zoom can automatically fit the current page width to the available screen space.
- Responsive layout adjusts desktop column widths and switches to a single-column layout on narrow screens.

## Features In Development
(none)

## Planned Features
- HEIC/HEIF support.
- Session persistence after browser refresh.
- Drag-and-drop photo reordering.
- Direct PDF generation without relying on the browser print dialog.

## Known Issues
- Browser print settings still need to match the selected paper size, orientation, margins, background graphics, and browser header/footer options.
- Converted output quality modes use JPEG; transparent PNG areas are rendered on a white background.
- Fill without cropping may change the displayed photo ratio to fill the frame. Use original ratio mode when preserving aspect ratio is required.
- Photos and B90 content live only in the current browser session.
- Very large photo batches depend on browser memory and device performance.

## Technical Architecture
- Single offline `index.html` file containing HTML, CSS, and JavaScript.
- No build step, package manager, or external runtime dependency for normal use.
- Browser Object URLs are used for imported images and generated output-quality cache.
- Canvas is used only for local JPEG conversion in non-original output modes.
- B90 import uses `TextDecoder` with UTF-8 first and Big5 fallback.

## Data Structure
- Runtime `state.projectSettings`: paper size, orientation, photos per page, image fit mode, output quality.
- Runtime `state.projectMeta`: case name and survey date.
- Runtime `state.photos`: imported photo records with source URL, original file, point fields, note, rotation, and output cache.
- Runtime `state.b90Text`: imported or manually edited B90 text.

## API Structure
N/A. The app is a browser-only local tool and does not expose a network API.

## Deployment Process
Open `index.html` directly in a modern browser, or serve the folder through a local HTTP server for verification.

## Dependencies
No application dependencies. Verification may use a local Python HTTP server and browser automation.

## Future Roadmap
- Add persistent local save/load for work sessions.
- Add drag-and-drop reordering.
- Consider direct PDF generation only if browser print settings become a recurring blocker.
