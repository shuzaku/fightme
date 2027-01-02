# mongo

## Project setup
```
npm install
```

### Compiles and hot-reloads for development
```
npm run serve
```

### Compiles and minifies for production
```
npm run build
```

### Check types
```
npm run type-check
```

### Lints and fixes files
```
npm run lint
```

### Customize configuration
The site is built with Vite: see `vite.config.mjs` and the [Vite docs](https://vite.dev/config/).
#fightme

## Browser checks

```
npm test
```

Opens the main pages in Chrome and tries sign-in, favourites, follows and the posting forms. It starts its own copy of the site on port 8099 with made-up data and no internet, so it never touches the live database. Chrome must be installed.

- `npm test -- forms` runs one file.
- A request the fake API doesn't know fails the check: add an answer in `tests/support/fake-api.ts`.
- `tests/known-bugs.spec.ts` lists bugs that are expected to fail until someone fixes them.
