# [f78's website](https://www.f78.be)

The third version of my website, this time made using [Astro](https://astro.build) +
[Preact](https://preactjs.com). It is loosely based on the
[official Astro blog template](https://github.com/withastro/astro/tree/main/examples/blog).

The final site is currently deployed to Cloudflare Workers, although that's subject to change
because it breaks a few parts of the website.

_Third time's the charm, right?_

## Browser support

This website is best experienced with a **fairly recent version** of a browser based on **Chromium,
Firefox or Safari**. A somewhat powerful device is also recommended, particularly if you want to
enable the various fancy visual effects.

I only test up-to-date versions of Vivaldi (based on **Chromium**) on both **Linux** and
**Android**, and occasionally Safari on macOS, as well as Firefox. (I do not yet have a way of
testing on iOS due to the official simulator taking up too much disk space.)

That could mean there is a chance an issue might pop up on an older browser, however I also mostly
stick to features that are
[Baseline Widely available](https://developer.mozilla.org/en-US/docs/Glossary/Baseline/Compatibility)
(which have been supported by the major browsers for at least 2.5 years), so that shouldn't really
happen.

### Media

All media files, like images, audio and videos, are compressed quite a bit in order to reduce the
size of this repository, as I don't want to deal with a CDN for now. Of course, I'll do my best to
strike a good balance between compression and quality for each file.

- **Images** are automatically optimized by Astro using various formats and sizes to save your
  bandwidth. These will have a **lower quality**, so make sure to use the image viewer to download
  them.
  - The **image viewer** always displays (and downloads) the **source image**, which is typically in
    **WebP** or **AVIF** format. Both of these formats are Baseline Widely available, so if your
    browser doesn't support it, this website likely won't support your browser anyway.
- **Video** and **audio** will now be encoded as **VP9** and **Opus** respectively, using a **WebM**
  container. I use FFmpeg to encode these, with the help of [this script](./scripts/convert.ts)
  (available through `npm run convert`).
  - AV1 will not be considered for now since support for it can be iffy, especially with Safari and
    on older devices.
  - Before 29 November 2026, media was encoded as MP4 (H.264/AAC). These old MP4 versions will not
    be removed to allow for side-by-side comparisons on the website. They will forever take up space
    in Git regardless.

## Improvements over the old Jekyll site

- An expanded home page
  - I will add more pages later.
- Completely revamped styling... again (this time based on
  [Modern Normalize](https://github.com/sindresorhus/modern-normalize))
- A work-in-progress animated starry background using WebGL
  - This, along with some other effects, is disabled by default on mobile browsers (for performance
    reasons, just to be safe), or when
    [reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)
    is enabled. You can always toggle it yourself with the next thing:
- A quite in-depth preferences page for you to tweak the website to your liking
  - More settings will be added over time.
- Several modern features provided by Astro, like page transitions and responsive images
- Experimental custom media players, featuring a fancy audio visualizer
- And much more!

## Looking to clone this repository?

> [!NOTE]
> This section may be moved to dedicated contribution guidelines in the future.

There are 2 things you need to keep in mind.

- First, this repository uses
  [Git LFS](https://docs.github.com/en/repositories/working-with-files/managing-large-files/installing-git-large-file-storage)
  to store media files. If not installed properly, these files will be cloned as Git LFS pointers
  instead of actual files, which is bound to cause issues.
  - If you forgot to install it before cloning, or the media files are still Git LFS pointers for
    some reason, use `git lfs pull`.
- Second, **submodules** are also used for things like the serif font (Edwin). If you don't clone
  them, Astro will crash with a file system error.
  - Haven't cloned yet? Then make sure to use `git clone --recurse-submodules`.
  - If you already cloned it and forgot about the submodules, run
    `git submodule update --init --recursive` inside the repository.

### Useful scripts

- `npm run dev` (or `npm start`) to start a local dev server
  - The dev server is exposed to your local network by default, and crashes if the port is in use.
  - It has also been configured to use HTTPS by default, so you can test features that require
    secure APIs across different devices. **You WILL get a warning about an invalid (self-signed)
    certificate**; either dismiss it, or run `npm run dev:http` instead to disable HTTPS.
- `npm run preview` to preview the production site
  - This now uses Wrangler for previewing, in order to match the production environment more
    closely.
- `npm run convert` to encode audio/video files for the website with FFmpeg (see the [Media](#media)
  section above)
  - Use `npm run convert -- --help` for syntax.
- `npm run update-deps` to check for dependency updates (`npx ncu` should also work)

### Branches

> [!NOTE]
> These branches may be subject to change in the future.

- [`main`](../main) contains the production website that's available at
  [f78.be](https://www.f78.be).
- [`dev`](../dev) holds some unfinished changes that are not quite ready for production. While it'll
  usually be available at [dev.f78.be](https://dev.f78.be), keep in mind that it is likely to have
  some issues.
- Other branches are for development purposes and aren't intended to be deployed. They should be
  merged with one of the above branches when ready.

## Licence

The content of the website (i.e. the written text and most media I made) is available under the
[Creative Commons Attribution-ShareAlike (CC BY-SA) 4.0 licence](https://creativecommons.org/licenses/by-sa/4.0/)
unless stated otherwise - see the [LICENSE-CONTENT](./LICENSE-CONTENT) file.

Some media files may have a different licence. The copyright information for each file should be
clearly labelled in its corresponding fullscreen viewer; please create an issue if this isn't the
case. It is also possible that the displayed licence is wrong due to a mistake on my part, so
contact me when in doubt.

The source code (like Astro components, TypeScript files, SCSS stylesheets, etc.) instead falls
under the [MPL-2.0 licence](./LICENSE). Do note that the quality of this code may not be the best,
as I'm still actively learning Astro and (P)react. You are welcome to make improvements, though.
