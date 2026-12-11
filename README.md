# Above.D.Inject - AutoMap.js Feature Inventory

## Markdown Chapters

- Getting Started
    - [Project Information](#project-information)
    - [Quickstart Guide](#quickstart-guide)
- project features
    - [1. Anomal Info Panel](#1-anomal-info-panel) (Main Panel)
    - [2. Image Viewer Panel](#2-image-viewer-panel)
    - [3. Extra Tools Panel](#panel-3-extra-tools)
    - [4. List Checker Panel](#panel-4-list-checker) (New Panel)
    - [5. Misc / Extra Changes](#5-misc--extra-changes)

## Project Information


### What is this

- A userscript that adds features on top of SolarGain AutoMap
    - Run by TamperMonkey (browser extension) every time AutoMap loads
    - No install on the machine, no changes to SolarGain itself
- Adds panels, keybinds, QA checks and speedups to the existing page
- Turn it off in TamperMonkey and the page goes back to how it was

### How it works

- The script loads after the page, then:
    - Reads the page's own anomaly data, already in the browser
    - Moves / restyles the page's existing controls into new panels
    - Adds new UI (List Checker, Image Viewer tools, filters etc.)
- Every action (save, delete, move, fix) clicks the page's own buttons / flows
    - Same as doing it by hand, so SolarGain's own server checks and permissions still apply
- Settings are saved in the browser (localStorage)
    - Per browser / per PC, not per user account
    - Clearing site data resets them

### Security / Privacy

- Runs entirely locally in your browser
- Sends no data anywhere
    - No tracking, analytics, or outside servers
    - The only server traffic is SolarGain's own, the same requests the page already makes
- No extra access: it can only see and do what you can already see and do while signed in
- The code is public in the repo and can be read in full
- Script updates come from the repo through TamperMonkey

### Limitations

- Runs on top of the page, not part of SolarGain
    - No access to SolarGain's backend, database or source code
    - Can only work with what the page already loads and shows
    - Can't add new data fields, change what's saved, or fix server side bugs
- Relies on how the page is built at the moment
    - A SolarGain update can break features without warning
    - If something breaks, turn the script off in TamperMonkey to confirm it's the script and not the page
- Values worked out by the script (List Check rows, distances, box sizes) come from the data the page loads
    - These are guides to help QA, not a replacement for checking
- Saved per browser: settings and layouts don't follow you to another PC
- Only tested on Chrome / Edge with TamperMonkey

## QuickStart Guide

### Setup

> Disable or uninstall any previous JS injection extensions, as they may conflict with this version.

- Could be setup as standalone from Above.D.Inject solution
    - Would need minor alterations to file structure
- Chrome Setup
    1. Setup TamperMonkey
        - Get TamperMonkey
        - Chrome web Store: <https://chromewebstore.google.com/>
        - TamperMonkey: <https://chromewebstore.google.com/detail/dhdgffkkebhmkfjojejmpbldmpobfkfo>
        - ![](imgs/setup/chrome_tm_store.png)
    2. Allow UserScripts
        - Navigate to Extension settings and click allow user scripts
        - ![](imgs/setup/chrome_tm_manage_extension.png)
        - ![](imgs/setup/chrome_tm_allow_scripts.png)
    3. Install Above Inject
        - > Link: <https://raw.githubusercontent.com/AdamKenning/Above-Inject/main/main/root.user.js>
        - Paste this link into your brouser search and TamperMonkey will automatically intercept it
        - ![](imgs/setup/repo_link.png)
        - Click install then reload solargain and it should work
        - ![](imgs/setup/tm_repo_install.png)

- Edge Setup
    1. Setup TamperMonkey
        - Get TamperMonkey
        - Chrome web Store: <https://microsoftedge.microsoft.com/addons/Microsoft-Edge-Extensions-Home>
        - TamperMonkey: <https://microsoftedge.microsoft.com/addons/detail/tampermonkey/iikmkjmpaadaobahmlepeloendndfphd>
        - ![](imgs/setup/edge_tm_store.png)
    2. Allow UserScripts
        - Navigate to Extension settings and click allow user scripts
        - ![](imgs/setup/edge_tm_manage_extension.png)
        - ![](imgs/setup/edge_tm_allow_scripts.png)
    3. Install Above Inject
        - > Link: <https://raw.githubusercontent.com/AdamKenning/Above-Inject/main/main/root.user.js>
        - Paste this link into your brouser search and TamperMonkey will automatically intercept it
        - ![](imgs/setup/repo_link.png)
        - Click install then reload solargain and it should work
        - ![](imgs/setup/tm_repo_install.png)

### Old-New Panel Mappings

> This will be the default view on first open

- Old to New Layout Mappings
- Page now split up into 4 sections
    - [Panel 1: Anomal Info](#panel-1-anomal-info) (main)
    - [Panel 2: Image Viewer](#panel-2-image-viewer)
    - [Panel 3: Extra Tools](#panel-3-extra-tools)
    - [Panel 4: List Checker](#panel-4-list-checker) (new)
- Preexisting panels 1,2,3 have recieved new features
- Panel 4 is new and incorporates extended list checking

- OLD
![](imgs/quickstart/old_layout.png)

- NEW
![](imgs/quickstart/new_layout.png)



## 1. Anomal Info Panel

![](imgs/anomaly_info/panel.png)

### 1.1. Open/Close [Panel 2: Image Viewer](#panel-2-image-viewer)

- n/a: self explanatory

### 1.2. Open/Close [Panel 2: Extra Tools](#panel-3-extra-tools)

- n/a: self explanatory

### 1.3. Open/Close [Panel 2: List Checker](#panel-4-list-checker)

- n/a: self explanatory

### 1.4. Enable/Disable Dark Mode

- Switches between the two colour themes
    - Light Mode (Default)
    - Dark Mode

![](imgs/anomaly_info/light_mode.png)
![](imgs/anomaly_info/dark_mode.png)

### 1.5. Block Move

> Keybind = B

- Different from prexisting group move
- Allows for mixed multi-module moving
    - Useful for mass moving modules E.g. incase of 1 row/col miscount
- Visual previews
    - "Anchor" point
    - Crosses for source modules
    - Dot previews for destination modules
- Saftey
    - Destination Validation
    - Built in UNDO at and of move
    - Interruption protection

![](imgs/anomaly_info/block_move_pre.png)
![](imgs/anomaly_info/block_move_post.png)

### 1.6. Information

> Keybind = I

- Opens the Info popup
- Quick overview of every added feature, grouped by area
    - Keybinds, Map, Filters, Appearancei, Anomaly panel, Image window, List Check, Map tools, Layers etc.
- First place to look if unsure what a button does

![](imgs/anomaly_info/info.png)

### 1.7. Keybinds

> Keybind = K

- Shows every keybind as a small label on its button / box, all at once
    - K again, Esc, any click or scroll hides them
- Reminder on page load: "Press I for Info, K for keybinds"
- Keybinds

| Key | Action |
|---|---|
| S | Save |
| D | Delete |
| F | Fix (Edit) |
| X | Move |
| C | Group Move |
| B | Block Move |
| Esc | Reset |
| Q / E | Previous / Next anomaly (List Check order, hold to keep stepping) |
| Tab | Cycle defects on this module |
| R / T | Root cause / Defect type list (then type its number, S to save) |
| Z | Colouring: defect type / root cause |
| Z + number | Colouring by List Check row (see [1.9](#19-defect-colour-mode)) |
| W | Toggle the last switched map layer |
| A | Image viewer: zoom to boxes |
| 0-9 | Search a defect number |

![](imgs/anomaly_info/keybinds.png)

### 1.8. Panel Orientation

- Switches the panel between wide (horizontal) and narrow (vertical)
    - Wide: sections side by side, along the top / bottom of the screen
    - Narrow: sections stacked, down the side of the screen
- Remembered between sessions, and saved as part of a layout

![](imgs/anomaly_info/orientation_h.png)
![](imgs/anomaly_info/orientation_v.png)

### 1.9. Defect Colour Mode

> Keybind = Z 

- Changes how modules are coloured on the map
- Z button alone: switches between
    - Defect type (Default, the page's own colours)
    - Root cause (colours spread apart per site)
- Hold Z + type a number + let go: colour by a [List Check](#panel-4-list-checker) row
    - Numbers fixed per row (not affected by dragging rows round)

| Key | Row | Key | Row |
|---|---|---|---|
| Z+1 | Defect Type | Z+8 | Modified By |
| Z+2 | Root Cause | Z+9 | Ref Box Size |
| Z+3 | Peak Temp | Z+10 | Box Size (Avg) |
| Z+4 | Ref Temp | Z+11 | Box Count Diff |
| Z+5 | Gradient | Z+12 | Reference box distance |
| Z+6 | Irradiance | Z+13 | Snip To Screen Centre Distance |
| Z+7 | Modificaiton Age | z+... | etc. |

- Number rows: red = lowest, cyan = highest
    - Lowest / highest module per zone get a red / cyan outline and blink when switched on
- Text rows (Modified By): one colour each
- Button tooltip lists every Z number

![](imgs/anomaly_info/colour_rc.png)
![](imgs/anomaly_info/colour_type.png)
![](imgs/anomaly_info/colour_age.png)

### 1.10. Defect Frame Arcs

- Draws lines between anomalies in frame order (per zone)
    - Green: next frame
    - Grey: same frame
    - Blue: between modules of the same anomaly (group)
    - Purple ring: first anomaly of each zone
- Shows missed / back-filled anomalies and the flight path at a glance
    - Useful for accidentally overwritten modules accross the site
    - Or accidental group with 1 module far far away
- Needs [Frame Number](#21-frame-label) to work

![](imgs/anomaly_info/frame_arcs.png)

### 1.11. Zone/Group/Mods info

- Single Merged Status line at the top of the panel
    - Zone: current zone
    - Mods: modules selected
    - Group: modules in this anomaly's group

![](imgs/anomaly_info/zone_group_mods_info.png)

### 1.12. Zero Button

- Hover the gradient box: shows red **ZERO**
- Click: sets Peak and Ref to 0 (flashes green when done)
    - Useful for Missing Mod, Tracker, Visuals for repeated zeroing

![](imgs/anomaly_info/zero.png)

### 1.13. Defect Type / Root Cause

> Keybind = T (Defect Type), R (Root Cause)

- Defect type and root cause tinted same colour as on the map / filters
- Open Defect Type / Root Cause drop downs with T/R
- Then Numbered list (Selectable by typing number)

![](imgs/anomaly_info/dt_rc_dropdown.png)

### 1.14. Edit -> Fix

> Keybind = F

- Page's "Edit" button renamed to Fix (key F)
- Same function, just renamed
- Frees up "E" key used for [prev/next](#115-prev-next-repurpose)

![](imgs/anomaly_info/edit.png)

### 1.15. Prev Next Repurpose

> Keybind = Q (Prev), E (Next)

- Repurposed from checking stacked defects only -> checking all defects
    - Still opens each stacked defect individually too
    - See [Defect (1/2) button](#116-defect-12-button) for defect cycling
- Prev / Next (Q / E) step through anomalies in [List Check](#panel-4-list-checker) order
    - Follows List Check sorting / filters / errors only
    - Filtered out anomalies are skipped
- Hold Q / E to keep stepping

### 1.16. Defect (1/2) button

> Keybind = Tab

- New method to cycle through just the modules defects
    - Incase of stacked defects to only compare them
- Click / Tab: cycle through this module's defects

![](imgs/anomaly_info/defect_cycle.png)

### 1.17. Drag bar show/hide QA

- Drag bar on the panel edge resizes the panel
    - Vertical layout: drag down / up changes the QA note height
    - Horizontal layout: drag right / left changes width
- Drag far enough: hides QA section (status + note) to save space
    - QA notes per-module barely used if at all anyway 
    - Dashed ghost previews it before it opens
- Also compacts save,reset,fix etc. buttons to icons only

![](imgs/anomaly_info/qa_drag.png)

## 2. Image Viewer Panel

![](imgs/image_viewer/panel.png)

### 2.1. Frame Number

- Frame number of the open anomaly
- Shakes when frame is unknown (?)
    - Click: Choose what part of image filename to use as frame number
    - Database (Default): the database, if it looks right
- File name block: a number taken from the image file name
    - Only used when a record has no frame number
- Used by [Frame Arc Lines](#110-defect-frame-arcs)
- Useful e.g. in UHD when edit does not link back to FlyBy
    - Can still know where exactly in footage snip came from

![](imgs/image_viewer/frame_number.png)

### 2.2. Preload Images

- Loads next/prior 5 defect images (RGB+Thermal) in the background
    - Allows prev/next to flip faster between defects
- For even faster loading, close other tabs that use the same images
    - E.g. AutoMap, Analyst Survey

### 2.3. Disable Cache

- OFF (Default): reuse cached images unless they've been modified (smart cache)
- ON: always skip the browser cache (hard reload every image)
- Useful for seeing changes to edited images when browser hold on to old image

### 2.4. Fade Images

- Soft fade between images when switching anomaly
- May be appreciated to make defect seeking less flickery

### 2.5. Zoom Level

> Keybind = SHIFT

- Hold Shift over an image: zooms in under the mouse
    - Both images zoom to the same spot
- Click the button / Shift + mouse wheel: change the zoom level
- On zoom, hides [Measure Box](#211-measure-box) and [Centering Guides](#212-snip-centering-guides)

![](imgs/image_viewer/shift_zoom_pre.png)
![](imgs/image_viewer/shift_zoom_post.png)

### 2.6. Measure Box Drift

- Measure box: thin dark blue outline on the thermal image, always on
- Fades when the mouse is near it / [Shift Zoomed In](#25-zoom-level)
- Measure box sometimes drifts inwards ?
    - Possibly because FlyBy draws boxes on a view smaller than the image
- Button opens popup to scale the box out from the image centre
    - \- / + or mouse wheel, 1.00 - 1.10
    - Default: image width / (width - 18), 640 / 622 on M3T

![](imgs/image_viewer/measure_box_drift.png)

### 2.7. Auto Zoom

> Keybind = A

- Zoomes RGB/Thermal to smallest bounding box containing all boxes
    - Bounding box has buffer margin for RGB/Thermal misalignent
    - Bounding box same aspect ratio as origional image 
- Does not hide [Measure Box](#211-measure-box) or [Centering Guides](#212-snip-centering-guides)
- Can be paired with [Manual Zoom](#25-zoom-level) for further zoom
- Meant as main workflow to focus imporant information on image

![](imgs/image_viewer/auto_zoom_pre.png)
![](imgs/image_viewer/auto_zoom_post.png)


### 2.8. Distance Annotation

- Annotates thermal image
    - Blue Line = Ref box to closest defect box
    - White Line = Image Centre to centre of defect box(s)
- Distances measured
    - Displaed in top left corner
    - Used in list checker row 12 and row 13
- Main purpose is to provide data for list checker
    - Also as a snip centering guide

![](imgs/image_viewer/distance_annotate.png)

### 2.9. Horizontal Layout

- Switches panel between vertical and horizontal layout

![](imgs/image_viewer/horizontal.png)

### 2.10. Close Panel

- Closes the image viewer panel

### 2.11. Measure Box

- Uses stored measure box positional information to draw measure box
- Useful for distinguishing where peak heating is coming from
    - E.g. Two stacked defects using different peak temps on a single module
- Avoids having to send defect to flyby just to view measurebox
- Prone to slight drifting, corrected via [Box Drift](#26-measure-box-drift)
- Fades away when hovered over and [manually zoomed in](#25-zoom-level)
    - To allow viewing detail underneath it

![](imgs/image_viewer/measure_box.png)

### 2.12. Centering Guides

- Edge arrows: 'free space' splits around [auto zoom bounding box](#27-auto-zoom)
    - Left / right and top / bottom, as % of free space
- Quick reference colouring
    - Green: 40-60%, Yellow: 25-75%, Red: beyond that
- Fade when the mouse is near them
- Serves as quick reference to how centered a snip is
    - Paired with auto zoom allows knowing centering without seeing full image

![](imgs/image_viewer/centering_guides.png)

### 2.13. Resize panel

- Drag the bottom right corner to resize the image viewer

## 3. Extra Tools Panel

![](imgs/extra_tools/panel.png)

### 3.1. Horizontal Layout

- Switches panel between vertical and horizontal layout

### 3.2. Close Panel

- Closes the image viewer panel

### 3.3. Zone Boundaries

- Zone boundries recieve distinct colours generated via hash
- Now when Zone boundries disabled, current zone still now perminenly enabled
    - Only outline and dimmed to not distract too much.
- When Zone boundries enabled, all zones boundaries visable
    - Current zone becomes bright, with outline and infill
    - Other zones become outline only and dimmed
- When all zones selected all zone boundries drawn
    - Bright outline, no infill
- Useful as quickreference
    - Can sometimes avoid needing to find and open KML

![](imgs/extra_tools/zb_disabled.png)
![](imgs/extra_tools/zb_enabled.png)
![](imgs/extra_tools/zb_all_zones.png)

### 3.4. Move Drone

- Magnet Icon to align drone icon to position on screen offcentre
- UI popout showing snap-to circles of useful positions
    - Red circle = Centre
    - Blue Circle = last position used
    - Suggested Circles = 3 largest empty areas of screen
- Useful when having large panels open
    - Can centre drone/relevant map area to custom position
    - Also for dual monitors to have drone closer to centre of vision

![](imgs/extra_tools/move_drone.png)

### 3.5. Rotate Map

- Opens Compass UI element and blurs rest other UI
- Drag compass knob to angle map
    - Or Mousewheel to rotate map by 1 degree 
    - Or Shift Mousewheel to rotate map by 10 degrees
- Click centre of compass or off compass to close UI
- Useful when map is at an angle relative to flyby
    - Avoids having to rotate monitor
- Regular map panning, module clicking etc. functions like normal

![](imgs/extra_tools/rotate_map.png)

### 3.6. Map Layers

> Keybind = W

- Every layer can now be toggled on / off
    - Keybind W: toggles the last layer toggled
- Grouped into
    - Default: the page's own layers
    - Useful: Tables, TableLines, TableRegister, Defects, Selection
    - Extra: every other map layer (zone outlines, anomaly order, block move marks etc.)
- W useful if a layer is too cluttered but still needs referencing regularly
    - E.g. A string layout that contains lots of other misc info

![](imgs/extra_tools/layers.png)

### 3.7. Map Keys

- Prexisting anomaly key
    - Now has counts of anomalies per defect type
- New root cause key
    - Also has counts of anomalies per root cause
    - Same colours as Z colouring / root cause filter
    - Site specific, colours can differ between sites

![](imgs/extra_tools/key_anomaly.png)
![](imgs/extra_tools/key_root_cause.png)

### 3.8. UI Layout

- 3 saveable layouts: Alpha, Beta, Gamma
- Saves position, size, wide / narrow, shown / hidden for every panel
    - Includes meta info (e.g. window size) to warn if different
- Clicking Layout (name): moves to the next saved layout and applies it
    - Ghost button stays where you clicked, so repeated clicks don't miss
    - Allows cycling through layouts without losing button
- Overwrite Layout: saves the current arrangement into the current slot
- Fresh browser: all three start as the default layout

## 4. List Checker Panel

![](imgs/list_checker/panel.png)

### 4.1. Shorthand Toggle

- ab button: shorthand names and narrower columns e.g.
    - Hot Spot -> HS
    - Gradient -> Grad
    - Root Cause -> RC
    - etc.
- Fits roughly twice as many anomalies on screen
- Hover a cell for the full name

![](imgs/list_checker/long_hand.png)
![](imgs/list_checker/short_hand.png)

### 4.2. Auto Colour Values

- Gradient colours numerical cells by row:
    - Green = lowest row value
    - Blue  = highest row value
- Error/warning/okay cells keep their red/amber/green
    - Gradient colours avoid error/warning/okay colours
-Quick way to spot odd values / trends along a row

![](imgs/list_checker/auto_colour.png)

### 4.3. Thin Film Mode

- TF button: thin film site
- Hot Spot / Multiple Hot Cells minimum gradient becomes 3 (instead of 4)
- Saved per survey

![](imgs/list_checker/tf_pre.png)
![](imgs/list_checker/tf_post.png)

### 4.4. SD Outlier values warning 

- σ (Lowercase Greek sigma) button
- Finds numerical outliers in data through standard deviation
    - Not conclusive but possibly erroneous
    - Amber warning on cell when over 3 SD from row avg
    - Only with 5+ anomalies in play
- Row label tooltip shows the row's Min/Max/Avg/SD

![](imgs/list_checker/sd_warning.png)

### 4.5. Filter by warning/errors

- Clicking ! button shows only anomalies with an errors
- Clicking again shows only errors or warning
    - Button becomes ?
- Cells marked okay (green) greyed out
- Rows with nothing flagged are greyed
    - Type / Root Cause always shown
- Prev / Next (Q / E) then only steps through flagged anomalies

![](imgs/list_checker/filter_by_errors.png)

### 4.6. Show/Hide filtered columns

- When using filter by e.g. defect, non releavent anomalies greyed out
- On: This filter button fully hides them completely
- Off (Default): anomalies left out by the map filters  greyed out

![](imgs/list_checker/filter_by_map_filters.png)

### 4.7. Close Panel

- Closes the List Checker

### 4.8. Defect ID Row

- Anomaly number of each column
    - Highlighted if row contains Error or Warning
- Click: opens that anomaly (first module of a group) and centres the map on it
    - Currently Open / last open anomaly's column outlined
- Q / E keeps it 2nd from the left, so columns slide through the outline
- Scrolling here always scrolls left/right to prev/next anomalies

![](imgs/list_checker/defect_id_row.png)

### 4.9. Main value grid

- One cell per anomaly per row
    - Mouse wheel: scroll anomalies left / right
    - Shift + wheel: scroll rows up / down
- On cell Hover
    - Cut off text expands
    - Error/warnging reasons show as a tooltip
- Click a red / amber cell: marks it okay (green, no longer counted)
    - Click again to undo
- If a value changes later it gets checked again

![](imgs/list_checker/main_value_grid.png)

### 4.10. Multi sort column

- Click a row's sort cell to sort the anomalies by that row
    - Click order = priority (1st main key, 2nd breaks ties, ...), shown as 1↑ 2↓ etc.
    - Click again to reverse / unselect
- Grey key: no effect, higher priority keys already decide the order
- Bin at the top: clears all sorting
- Natural order: numbers by value, text 0-9 then a-z, empty cells last
- Prev / Next (Q / E) follow this order
- No sort set = Ordered by defect ID

![](imgs/list_checker/multi_sort.png)

### 4.11. Row Title Column

- Drag a row title (grab hand) to reorder rows
- Hover: full name, error/warning count, Min/Max/Avg/SD
- Highlighted by if row contains Errors/warnings
    - Clicking jumps to first one
- Each row also usable as a map colouring: Z + number
    - Numbers fixed, not affected by reordering

| Z | Row | Short | What it shows | Checks |
|---|---|---|---|---|
| 1 | Defect Type | Type | Defect type, map colour | Rules below flag it red |
| 2 | Root Cause | RC | Root cause, map colour | |
| 3 | Peak Temp | Peak | °C | Must be 0 for Missing Module / Tracker / Visual |
| 4 | Ref Temp | Ref | °C | Must be 0 for Missing Module / Tracker / Visual |
| 5 | Gradient | Grad | Peak - Ref | HS / MHC under 4 (3 thin film), HJB under 7 |
| 6 | Irradiance | EC | W/m² | SD only |
| 7 | Age | Age | Last modified (or created) time | SD only |
| 8 | Modified By | By | Who made that change, "(you)" for you | |
| 9 | Ref Box Size | RefS | Ref box area px, hover w x h | No ref box (except Visual / Missing Module) |
| 10 | Box Size (Avg) | BoxS | Average regular box area px | SD only |
| 11 | Box Count Diff | BoxDiff | Modules in group - thermal boxes | 0 good, negative red, positive amber. Strings: amber if not the site's usual diff |
| 12 | Reference Box Distance | RefDist | Ref box to nearest box, px | SD only |
| 13 | Snip To Screen Centre Distance | SnipDist | Boxes' centre to image centre, px | SD only |

![](imgs/list_checker/row_title_column.png)

### 4.12. Show/hide rows

- Clicking small circle button on a row title collapses that row (0 Height)
    - Collapsed rows leave one expand circle button (offset)
    - Click to bring them back
- Multiple adacent collapsed rows share expand button
    - Clicking expand expands all collapsed rows in group
- Circle button turns highlited red/yellow if a row has errors/warnings
    - Expand button shared by collapsed rows, highlights if any of them contain errors/warnings

![](imgs/list_checker/collapse.png)

### 4.13. Bottom slider

- Shows how far along the anomalies you are
- Drag the dot to move along them

### 4.14. Panel corner drag resizer

- Drag the bottom right corner
    - Width: freely, more / fewer anomaly columns
    - Height: in whole rows (rows shown before the list scrolls)
- Saved, and part of a layout

## 5. Misc / Extra Changes

### 5.1. Top Nav Bar Filters

- Filter by defect or status: now filters instantly on the map
    - Used to re-download the zone, and only worked once a zone was picked
    - Even then barely workd
    - Now includes counts per defect/status + colour key
- Filter by root cause: new box next to it
    - Only root causes present in the zone (or site with All Zones)
    - Also includes counts per defect/status + colour key
    - Root cause colours generated by hash per site
        - Consistent within site, not between sites
        - Chosen to maximise coloure uniqueness for easier analysis
- Non-matching anomalies are dimmed, not removed
- Hover an entry: previews that one alone
- Within a box: any of the picks. Across boxes: all must match
- [List Checker](#4-list-checker-panel) and Q / E follow the filters

![](imgs/misc_extra_changes/filter_anomaly.png)
![](imgs/misc_extra_changes/filter_defect.png)

### 5.2. Map Speedups

- Old rendering
    - The page draws every module, table and line on a canvas
    - Normally the whole canvas is wiped and redrawn in one go on every pan / zoom
    - Big sites / All Zones = tens of thousands of shapes, so the page freezes until it's done
        - Regularly 2+ seconds per pan (including moving flyby frames)
        - Extremely slow
    - Old rendering overhauled for responsive speedups
- Time Sliced Drawing
    - Shapes sorted before drawing: on screen first, off screen after
        - Includes a 25% buffer round the view (accounts for map rotation)
        - Layers with lots of parts (200+) split so their on screen parts go first too
    - Drawing split into chunks; a tiny slice of time each frame
        - Page keeps responding (mouse, keys, panels) while the map is still drawing
    - Panning / zooming again mid-draw cancels the old draw straight away instead of finishing it first
- Merged Module Blocks
    - Module outlines (TableRegister layer) that share edges joined together
    - Modules -> rows -> strips -> blocks
    - Drawn as a few big filled shapes instead of thousands of small ones
    - Worked out once per layer, then reused
- Pan Cache
    - On pan, the old finished picture saved and pasted back in its new position
        - Only the newly uncovered strip at edge drawn
    - Shapes fully inside pasted area are skipped
        - Used on Tables, TableLines, TableRegister and Anomaly order layers
        - Not used mid-zoom (Render would be the wrong scale) - Fully redrawn

- (Tested on Royalla) 
    - Old: ~2.5s for full redraw (Non-interruptable i.e. unresponsive)
    ![](imgs/misc_extra_changes/old_performance.png)
    - New: ~0.2s for full redraw (Interruptable i.e. still responsive)
    ![](imgs/misc_extra_changes/new_performance.png)

### 5.3. Loading Spinner

- Zone change / All Zones: map blurred with a spinner while the site data loads
- Clears as soon as the page has the data (hierarchy keeps loading in the background)
- Useful to distinguish waiting for a large zones data to load vs a frozen webpage

![](imgs/misc_extra_changes/loading_spinner.png)

### 5.4. Draggable Panels

- Every panel moved by dragging its title bar
    - Last dragged panel sits on top of others
    - Panels can't be dragged off screen or under the top nav bar
    - Pulled back on screen when the browser is resized
- Panel Collision / Panel Ghosts
    - A dragged panel stops at the edge of another panel (small gap kept)
    - Keep pushing: dashed ghost shows where it would land on the other side
    - Push far enough: jumps there and carries on dragging
    - Avoids panels ending up stacked on top of each other unless really wanted

![](imgs/misc_extra_changes/panel_dragging.png)

### 5.5. Remember Map View

- Old behaviour: Page reload lost your position
    - Annoyance as would have to go search where you were
- Reload keeps the map where it was (same zone, within the last hour)
    - Not saved when the view is "lost" (see Lost Map Warning)

### 5.6. Lost Map Warning

- Zone completely off screen (panned / zoomed away from it)
    - Arrow at the map edge pointing towards the zone, follows map rotation
    - Click the arrow: zooms back to fit the zone
- Orange border round the screen when the view is lost
    - Zone off screen, or zoomed too far in / out
    - View won't be remembered on reload while it shows (resets to default)
    - Stops getting lost in empty map with no idea which way the site is
- Also useful when accidentally zoomed so far in you cant see anything
    - E.g. inbetween two tables

![](imgs/misc_extra_changes/lost_map.png)

### 5.7. FlyBy Drone Marker

- Drone icon glides with the map instead of jumping each frame
    - Less jarring then immediatly snapping to next position
    - Synced with map glide animation
- Also Drone marker is click-through, doesn't block clicking modules
    - Before couldnt click module if drone happend to be directly ontop it
    - No function to clicking drone so clicks pass through to module

### 5.8. Defect Number Search

- Typing numbers anywhere with nothing selected starts typing in defect number search
    - Enter/space to search
- Useful since its a common action
    - Avoids having to move the mouse up there

### 5.9. Backend / Console

- For troubleshooting, not day to day use
- Everything saved in the browser (localStorage), per browser not per user
    - Some settings per survey: frame rule, thin film, measure box drift, okay-marked cells
- Reads the page's own anomaly data directly, no extra server requests
- Uses the page's own buttons / flows (save, move etc.), so server side checks still apply
- List Check cells worked out one by one: an odd record shows "?" (reason on hover) without breaking the rest
- Console commands
    - akMoveModule(source, target): move a defect by script
    - akExportLayouts(): copy the current layouts
    - akQA.model(): List Check data