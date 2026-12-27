# Working on this app

- Every change people will notice (a new page, game or tool, or a big change to one) needs a line at the top of `NEWS` in
  `news.js`, in the same pull request, with a picture of the real page. That line is how everyone who has the app finds out. Skip it for fixes and small polish.
  Write one plain sentence a child of 8 can read. This repository is public, so never use a real person's name in it.
- When a file changes, raise its `?v=` tag in `index.html`, `kid/index.html` and `sw.js`, and raise the `pokedex-app-v` number
  in `sw.js`. Phones keep the old file otherwise. This includes `news.js`.
