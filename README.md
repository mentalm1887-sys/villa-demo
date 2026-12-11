# The Villa Residence website

## What is in this folder
- index.html, css/, js/, img/  The complete website. img/gallery holds your 12 originals, unchanged.
- js/config.js                 Enquiry service and optional film settings.

## Put it online
Upload the whole folder to any static host (Netlify Drop, Vercel, Cloudflare Pages, GitHub Pages, cPanel).
To preview on your computer, run `python3 -m http.server` inside the folder and open http://localhost:8000.
Opening index.html by double-click shows a still version, because browsers block the animation for local files.

## Connect the enquiry form (required before launch)
1. Create a free form at web3forms.com or formspree.io.
2. In js/config.js set `endpoint` (and `accessKey` for Web3Forms).
3. Send one test enquiry and check that it arrives.
Until then the form tells visitors the message was not sent.

## Before launch
- Confirm you hold the rights to publish all 12 photographs.
- The exterior photos show different buildings (see the list below). Use matching photos of one property if it is a real listing.
  01 buff brick, slate roof; 02 red brick, white columns, cupola; 09 red brick with rounded bays;
  10 cream stone mansion behind the pergola; 12 gabled honey-stone manor.
- Several photos are small (727 to 1024 px wide). Larger originals will look sharper full screen.
- Change the name "The Villa Residence" to the property's real name, and add address and contact details.

## Adding real AI video later
Generate one clip per location (image-to-video, 16:9, 5 s, no audio, photo as the first frame), join them in order
into one MP4, then set `film` in js/config.js with the second at which each location begins.
Encode with frequent keyframes so scrubbing is smooth:
    ffmpeg -i joined.mp4 -c:v libx264 -crf 22 -g 6 -pix_fmt yuv420p -an -movflags +faststart walkthrough.mp4

Add to every prompt: "Photorealistic. Keep the architecture, furniture, materials and colours exactly as in the image.
Smooth stabilised FPV camera. No new objects, rooms or people. No cuts."

1. Aerial: camera descends through thin clouds toward the villa and its drive.
2. Entrance: camera glides up the path and steps as the black double doors swing open inward.
3. Foyer: slow push toward the staircase, then a gentle tilt up to the chandelier.
4. Living hall: slow move past the sofas toward the glazing; flames flicker; leaves stir outside.
5. Dining hall: slow arc along the table; chandelier sparkles; curtains barely move.
6. Kitchen: slide along the island; soft reflections; garden leaves move outside.
7. Bedroom: glide from the sitting area toward the bed and doorway; curtains breathe.
8. Bathroom: slow push past the freestanding bath toward the showers; light shifts on the marble.
9. Pool: low glide over the water; ripples and window reflections.
10. Outdoor dining: move beneath the pergola; leaves sway; candles flicker.
11. Theatre: slow rise past the recliners toward the screen; ambient light glows.
12. Garden: camera rises and pulls back along the lavender path into warm sunset light.
