# Hero video credits

All four clips are from Pixabay. For each clip the Pixabay page was fetched and shows the licence line "Free for use under the Pixabay Content License" (Pixabay Content License: free commercial use, attribution not required, content may be modified; not allowed: selling unaltered copies, implying endorsement by depicted people or brands). Files were fetched with plain `curl` from the public Pixabay CDN (`cdn.pixabay.com/video/.../<id>_small.mp4`; `_large.mp4` for 224160 and 106066). Pexels pages answer HTTP 403 to automated requests, so no Pexels clip is used.

Theme: a golden-hour superyacht at anchor, a luxury motor yacht underway in an aerial shot, a drone approach to a sailing yacht on turquoise water, and a Phuket bay with sailing boats. No people in focus, no text, no watermarks. The amateur marina and dock aerials of the previous loop were removed (shaky, flat).

| #   | ID     | Title (Pixabay)         | Author         | Page                                                                | Licence label read                             | Used (source time)                                                                                       |
| --- | ------ | ----------------------- | -------------- | ------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1   | 224160 | Yacht, Luxury, Cruise   | FilipFilipovic | https://pixabay.com/videos/yacht-luxury-cruise-ship-224160/         | Free for use under the Pixabay Content License | superyacht at anchor, golden hour, 4-8 s (plus 3.5-4.5 s for the loop seam)                              |
| 2   | 106066 | Billionaire, Blue, Boat | redemoka       | https://pixabay.com/videos/billionaire-blue-boat-boats-106066/      | Free for use under the Pixabay Content License | luxury motor yacht underway, stable aerial with bow wake, 0.5-4.5 s (wide) and 11-15 s (cropped to 1.3x) |
| 3   | 237117 | Ocean, Sea, Aerial View | Oleh_1977      | https://pixabay.com/videos/ocean-sea-aerial-view-copy-space-237117/ | Free for use under the Pixabay Content License | drone approach to a sailing yacht, 0.5-4.5 s                                                             |
| 4   | 332778 | Drone, Aerial, Phuket   | FlyMore        | https://pixabay.com/videos/drone-aerial-phuket-thailand-332778/     | Free for use under the Pixabay Content License | Phuket bay, sailing boats underway, 0.2-4.2 s                                                            |

Loop: 5 shots of 4 s with 0.5 s cross-fades (3.5 s step), the first shot repeated at the end (starting 0.5 s early) and the output trimmed at the end of that cross-fade, so the last frame is the first frame (18 s, 24 fps, no audio). Length rationale: hero background best practice is 12-20 s, 4-6 shots of 3-5 s, continuous slow forward or diagonal motion; 18 s with 5 shots keeps the files small and the loop unobtrusive. Common grade: light `eq` (contrast, saturation), slight warm highlights and cool shadows, light `hqdn3d` denoise. Output: H.264 1080p (3.2 MB), VP9 1080p WebM (3.3 MB), H.264 720p (2.0 MB); the poster (AVIF/WebP) is the first frame of the 1080 MP4.

## Not used (checked)

Pixabay 284684 (aerial marina, handheld/shaky, removed on author feedback), 332781 (Phuket headland, dropped to keep five shots), 338174 (marina, black and white grade), 291088 (sailboats only dots on the horizon), 345350, 286049, 351290, 363905 (AI-generated), 168923 and 272540 (portrait), 106070 (small speedboat in clouds, not luxury), 91774 (small motorboat with people), 105813, 105814, 49466, 38371, 104490 (not luxury yachts). Mixkit "Restricted" clips and Pexels clips (pages blocked, licence not readable) are not used.

## Gaps

No free footage of rope or rigging close-ups, deck hardware or a crew at work with a readable licence was found. A second distinct luxury motor-yacht clip was not found on Pixabay (results are mostly AI-generated or moored), so 106066 is used in two cuts (wide and cropped). Pixabay licence text was read from each clip page; the site-wide licence page itself (pixabay.com/service/license-summary/) answers 403 to automated requests.

## Second source search (2026-11-16)

Mixkit (Mixkit Stock Video Free License read on clip pages: 4680, 5377, 5378, 4692, 40075, 40078, 40098; Restricted License on 47193, 27539, 7060, 33834, 11938), Coverr ("Free Commercial Rights" label read, but file URLs not reachable without the site UI) and Wikimedia Commons (no matching videos) were checked. No Mixkit clip is a luxury superyacht: results are dark Cabo bay shots, a people-filled catamaran, a silhouette sunset and a cluttered Phi Phi town aerial, none better than the current shots. Pixabay search pages and API answered HTTP 403/400 to automated requests this time, so no further Pixabay searches were possible. The current loop is kept unchanged.

## Revision 2026-12-24 (3-shot loop)

Author feedback: the superyacht (224160, dark hull, too large for the company's mid-size fleet) is removed, and the white motor yacht (106066) appeared twice, so it is kept once only. Current loop: 3 shots from the previous master (no new source files; Pixabay and Pexels pages answered 403, no free mid-size replacement with a readable licence was found). Shots: 106066 white motor yacht underway (master 4.0-6.5 s), 237117 sailing yacht on turquoise water (master 7.6-10.3 s), 332778 Phuket bay with sailing boats (master 11.0-13.5 s). Each shot slowed to 0.7x, 0.5 s cross-fades including the loop point, 10.0 s, 24 fps, no audio. Poster updated (first frame). Licence of all three is the Pixabay Content License as above.

## Revision 2026-12-24 (six-shot loop, Pexels added)

Author downloaded the clips from Pexels by hand. Licence: Pexels License (free to use, commercial use allowed, no attribution required; clips may be modified; not allowed: selling the unaltered clip or standalone, or implying endorsement by people or brands shown). Clip pages: https://www.pexels.com/video/<id>/ (the author's download list held the files; the uploader names were not recorded).

Loop: 19.3 s, 24 fps, 1920x1080, no audio, 0.5 s cross-fades, including the loop point (the last 0.5 s is a cross-fade into the first frame, so the last frame is the first frame). Shot order and source time (cut ranges):

| #        | Source                                                                | Licence                 | Used (source time)                      | Length |
| -------- | --------------------------------------------------------------------- | ----------------------- | --------------------------------------- | ------ |
| 1        | Pexels 6346159, traditional sailing yacht, aerial                     | Pexels License          | 0.5-7.0 s                               | 6.5 s  |
| 2        | Pixabay 106066, white motor yacht underway (current hero, 0.7x)       | Pixabay Content License | hero 0.0-2.4 s                          | 2.4 s  |
| 3        | Pixabay 237117, sailing yacht on turquoise water (current hero, 0.7x) | Pixabay Content License | hero 3.4-5.9 s                          | 2.5 s  |
| 4        | Pexels 15445798, small sports motorboat (about 6-8 m)                 | Pexels License          | 0.0-2.0 s, slowed to 0.8x (setpts 1.25) | 2.5 s  |
| 5        | Pixabay 332778, Phuket bay with sailing boats (current hero, 0.7x)    | Pixabay Content License | hero 7.1-9.2 s                          | 2.1 s  |
| 6        | Pexels 15560808, small white boat from above (about 5-6 m)            | Pexels License          | 4.0-9.8 s                               | 5.8 s  |
| pre-roll | Pexels 6346159 (loop seam, not shown as a separate shot)              | Pexels License          | 0.0-0.5 s                               | 0.5 s  |

Alternation: sailing, motor, sailing, motor, sailing, motor, back to sailing. Shots 2, 3 and 5 are cut from the previous 10 s hero, so they keep its 0.7x speed and its grade; shots 1, 4, 6 are graded with `eq` (contrast 1.04, saturation 1.05) and `hqdn3d` (light), like the earlier masters.

Shots 4 and 6 are small boats, not mid-size yachts (the brief was 12-24 m motor yachts and catamarans). Shot 4 has people in the cockpit and shot 6 is a small tender-sized boat. Shot 4 is cut before the camera boat's stern and outboard come into view. Shot 6 starts once the boat is fully in frame. These were the author's choice and are kept on that basis; replace them if a mid-size clip with a readable licence is found.

Output: H.264 1080p (6.6 MB), VP9 1080p WebM (2.5 MB), H.264 720p (2.5 MB); the poster (AVIF/WebP) is the first frame of the 1080 MP4 (sailing yacht, aerial). Contact sheets: ~/Agent OS/screenshots/2026-12-24-yacht-website-stock/.

## Revision 2026-12-24 (author order, balanced speed)

Order: 6346159 sailing aerial, 332778 Phuket bay, 15445798 motorboat (slowed to 0.56x), 237117 sailing yacht, 106066 white motor yacht. Shots 2, 4 and 5 come from the 18 s master (54b4dd2~1) at 0.8x. The 15560808 small-boat shot is removed (author: weak; no better clip in the download set). 16.4 s, 0.7 s cross-fades, seamless loop.

## Revision 2026-12-24 (calmer pace, anchorage second)

Order: 6346159 anchored sailing yacht (0.8x), 332778 Phuket anchorage (0.56x), 237117 sailing yacht (0.56x), 106066 white motor yacht (0.56x). The sports motorboat (15445798) is removed (author: unsure the company serves it). 18.7 s, 1 s cross-fades, seamless loop.

## Revision 2026-12-24 (bay first)

Order: 332778 Phuket anchorage, 6346159 sailing aerial, 237117 sailing yacht, 106066 white motor yacht. Slot 1 is reserved for a fly-through among anchored boats (no such clip in the downloaded set); the bay shot then moves to slot 2.

## Revision 2026-12-24 (white motor yacht removed)

Loop: 332778 anchorage, 6346159 sailing aerial, 237117 sailing yacht. Slot 1 waits for a walking-on-the-pier clip.

## Revision 2026-12-25 (current loop: loop draft v4)

Loop: 26 s, 24 fps, 1920x1080, no audio, cross-fades including the loop point. Master: `~/Agent OS/yacht-website/2026-12-24-loop-draft/yacht-loop-v4.mp4`; source files in `~/Agent OS/yacht-website/2026-12-24-stock/`. Pexels License: free commercial use, no attribution required, modification allowed; no selling of unaltered clips, no implied endorsement. Pixabay Content License as above.

| Shot | Source                                                           | Licence                 | Page                                   |
| ---- | ---------------------------------------------------------------- | ----------------------- | -------------------------------------- |
| 1    | Pexels 13102103, walk along a marina pontoon                     | Pexels License          | https://www.pexels.com/video/13102103/ |
| 2    | Pixabay 332778 (FlyMore), Phuket bay with sailing boats          | Pixabay Content License | see the first table                    |
| 3    | Pexels 8302956, marina from above                                | Pexels License          | https://www.pexels.com/video/8302956/  |
| 4    | Pexels 8303143, motor yacht at anchor, evening light             | Pexels License          | https://www.pexels.com/video/8303143/  |
| 5    | Pexels 6346159, sailing yacht on turquoise water, aerial         | Pexels License          | https://www.pexels.com/video/6346159/  |
| -    | Pexels 18303209, headland and beach: in the download set, unused | Pexels License          | https://www.pexels.com/video/18303209/ |

Outputs: `public/video/hero-1080.webm` and `.mp4` (desktop), `hero-720.mp4` (up to 760 px wide); the poster (`public/poster.webp`, `.avif`) is the first frame.

## Revision 2026-12-27 (sea chart design: one film per section, one aerial map)

The single hero loop above (loop draft v4 and all earlier ones) is no longer on the site; its files are removed from `public/`. Source list with every search and rejected clip: `~/Agent OS/yacht-website/2026-12-25-playful-mockup/assets/SOURCES.md`. Licences were read on 2026-12-25 and 2026-12-26. Unsplash License: free commercial use, edits allowed, no attribution; no selling of unmodified copies. The page names no place in the films, because most locations are not confirmed.

Films, all without sound, H.264, in `public/video/` with stills in `public/img/film/` (`-s` is the phone version):

| File                       | Section says   | Source                                                                                                                                                                 | Licence                 | Location                         | Changes                                                                                                  |
| -------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `marine`, `marine-s`       | marine service | Pexels 13102103, https://www.pexels.com/video/13102103/ (walk along a marina pontoon)                                                                                  | Pexels License          | not confirmed                    | 11 s loop, light grade, cropped to 680x900 and 800x480                                                   |
| `customs`, `customs-s`     | customs        | Pexels 8302956, https://www.pexels.com/video/8302956/ (marina from above)                                                                                              | Pexels License          | not confirmed                    | 11 s loop, light grade, cropped to 680x900 and 800x480                                                   |
| `visas`, `visas-s`         | visas          | Pexels 18303209, https://www.pexels.com/video/18303209/ (headland)                                                                                                     | Pexels License          | Phuket by eye, not confirmed     | 11 s loop, light grade, cropped to 1320x900 and 800x480                                                  |
| `concierge`, `concierge-s` | concierge      | Pexels 35874590 (RUBEN Villafana Hernandez), https://www.pexels.com/video/aerial-view-of-boats-on-tropical-island-coastline-35874590/ (bay, beach, many boats)         | Pexels License          | Ko Phi Phi by eye, not confirmed | 12 s loop, cropped to 960x830 and 800x480                                                                |
| `motto`, `motto-s`         | motto          | Pexels 28883739 (HUAHIN PILOT LAND & REAL ESTATE DRONER), https://www.pexels.com/video/aerial-view-of-koh-heh-island-beach-28883739/ (catamaran under way off a beach) | Pexels License          | Koh He, Phuket (uploader)        | 13 s loop, light grade, 1280x720 and 800x480 (phone: cropped on the right)                               |
| `contact`, `contact-s`     | farewell       | Pixabay 332778 (FlyMore), https://pixabay.com/videos/drone-aerial-phuket-thailand-332778/ (bay with a catamaran, evening light), cut from loop draft v4 at 5.7-9.54 s  | Pixabay Content License | Phuket (title)                   | slowed 1.8x with interpolated frames, 1 s cross-faded seam (5.8 s loop), cropped to 1600x740 and 810x540 |

The map in `public/img/map/` (six wide tiles, eight phone tiles) is one composed picture, graded, scaled and blended from:

| Part                   | Source                                                                                                                       | Licence                    |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| islands at the end     | Denys Nevozhai, https://commons.wikimedia.org/wiki/File:Ao_Nang,_Thailand_(Unsplash).jpg                                     | CC0 as labelled on Commons |
| resort beach and jetty | Ishan @seefromthesky, https://commons.wikimedia.org/wiki/File:Home_1_(Unsplash).jpg (place not stated)                       | CC0 as labelled on Commons |
| rocks                  | Alex Blajan, https://commons.wikimedia.org/wiki/File:Rocky_coastline_drone_view_(Unsplash).jpg                               | CC0 as labelled on Commons |
| marina                 | a frame of Pexels 8302956, https://www.pexels.com/video/8302956/                                                             | Pexels License             |
| shallows and reef      | @mike_swigunski (Ibiza, water only), https://unsplash.com/photos/a-white-boat-floating-on-top-of-a-body-of-water-H9mQC5pNzP0 | Unsplash License           |
| open sea               | @nikldn (Thailand, water only), https://unsplash.com/photos/aerial-photography-of-white-yacht-on-calm-waters-t-6GW8T6Jsc     | Unsplash License           |

`public/img/yacht/yacht.webp` and `shadow.webp`: cut out of a photo by @vicecityyachtclub, https://unsplash.com/photos/white-yacht-on-dark-calm-water-oP5Kq7ivCog, Unsplash License (one person painted out). `public/img/founder.webp`: the owner's own photo. Wake and light on the water: own code (`src/voyage/water.ts`); the `*-water.png` masks are own work. Fonts: Anton and Poppins, SIL Open Font License 1.1, latin subsets.

## Revision 2026-12-28 (close-ups for concierge, motto and contact)

Owner feedback: the first three section films are good, the later drone shots repeat. `concierge`, `motto` and `contact` (and their `-s` phone versions and stills) are replaced; they supersede the rows of those three in the table of 2026-12-27. Pexels License (https://www.pexels.com/license/, read 2026-12-28): free to download and use, modification allowed, no attribution required; identifiable people may not appear in a bad light; no implied endorsement by people or brands shown. The page gives no model release, so only clips without a recognisable face were taken. No sound, H.264, 24 fps, 1 s cross-faded loop seam, light grade and denoise.

| File                       | Section says | Source                                                                                              | Licence        | Cut and changes                                                                |
| -------------------------- | ------------ | --------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------ |
| `concierge`, `concierge-s` | concierge    | Pexels 28757054, https://www.pexels.com/video/28757054/ (brunch platter, hands pouring syrup)       | Pexels License | 23-36 s, 12 s loop, cropped to 960x720 and 800x426                             |
| `motto`, `motto-s`         | motto        | Pexels 8515865, https://www.pexels.com/video/8515865/ (arm working a winch on a teak deck, no face) | Pexels License | 0-8.8 s, 7.8 s loop, 1280x720 and 800x480                                      |
| `contact`, `contact-s`     | farewell     | Pexels 16067627, https://www.pexels.com/video/16067627/ (deck of a sailing yacht under way)         | Pexels License | 2-11 s, 8 s loop, cropped to 1600x740 and 810x540; a far small figure, no face |

Customs, visas and marine keep their films (the owner likes the first three). Checked and not used: passport clips (7010560, 7010563: national passports held to a studio backdrop), winch close-ups 6017925 and 6017929 (dark or grey), 4927979 and 4935865 (overcast, a second winch film), fruit on a boat 6003699-6003704 (dull light, a face in 6003699), and clips with recognisable faces (9750742, 36844706).

## Revision 2026-12-29 (order)

Owner feedback. `motto` now shows the sailing-deck film of Pexels 16067627 (was in `contact`); `contact` shows the headland of Pexels 18303209 (was in `visas`); the winch film is no longer used.

## Revision 2026-12-29 (owner clips for concierge and visas)

| File                       | Source                                                                                          | Cut and changes                                                                   |
| -------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `concierge`, `concierge-s` | owner download `14869167_1920_1080_30fps.mp4` (Pexels id 14869167, free licence per the owner)  | from 3 s, 11 s loop with 1 s seam, cropped to 960x720 and 800x426, lifted shadows |
| `visas`, `visas-s`         | owner download `7710497-hd_2048_1080_25fps.mp4` (Pexels id 7710497, free licence per the owner) | from 7 s, 10 s loop, cropped to 1320x900 and 800x480                              |

People in the concierge clip are seen mostly from behind; no model release is known.

`concierge`, `concierge-s` replaced again on 2026-12-29: owner download `6645771-hd_1920_1080_30fps.mp4` (Pexels id 6645771), 0-9 s (a dog appears later), brightened, hands only, no faces.

## Revision 2026-12-30 (handshake for customs)

| File                   | Source                                                                                                          | Licence        | Cut and changes                                                                                                                                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `customs`, `customs-s` | Pexels 8426049, https://www.pexels.com/video/8426049/ (handshake over documents, no faces; link from the owner) | Pexels License | whole 8 s clip, 6.9 s loop with 1 s seam, contrast curve and saturation 1.25, cropped to 680x900; the phone version is zoomed out on a blurred surround, 800x480. Replaces the marina from above (8302956). |

## Revision 2026-12-30 (immigration desk for visas)

| File               | Source                                                | Licence        | Changes                                                                                                                                                                                         |
| ------------------ | ----------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `visas`, `visas-s` | Pexels 3747854, https://www.pexels.com/video/3747854/ | Pexels License | first 1.2 s at a fifth of the speed (before the second official walks in), forward loop with a 1 s seam, cropped to the sign and the desk (no other signage in frame). Replaces Pexels 7710497. |
