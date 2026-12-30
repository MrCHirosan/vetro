# TV inventory for Tizen 5

The TV can supply an app's package through either the application record or the package's list of app IDs. This read-only screen combines both sources and displays known siblings, conflicting mappings and running app contexts. It works independently of the background service. It does not infer a package from an app's name or ID. This is an independent compatibility change for older TVs, inspired by the observations in issue #35.

In the app-only build, open **Diagnostics**, wait for the checks to finish and press **Right**. The first page groups common advertising, analytics, voice and TV Plus IDs. These are lookup labels, not a removal list. The next pages cover running contexts, shared packages and all reported apps. Up and Down move between entries. Left and Right change pages. OK opens details. Back closes details or returns to Vetro. The screen currently uses German labels.

## Foreground-only test build

From the app directory, run `node inventory/build.cjs` to create the unsigned `dist/vetro-check.wgt`. This small optional package has a separate identity. It requests only application and package information. It has no network access, service, automatic startup or control functions. Back exits this build. You can remove Vetro Check from the TV's Apps menu without removing Vetro.

Both builds use the same inventory view and collector. The view requests the three lists once per visit. If the screen shows “Offen”, Tizen did not report a running context. A missing result does not prove a service is stopped. Package membership is limited to visible records. The TV can withhold records, deny an API or report different identifiers. No result authorizes a deletion. When the icon is missing or inaccessible, the view uses initials.

## Checks

From the app directory, run `node tests/tv-inventory.test.cjs`, `node tests/tv-inventory-view.test.cjs`, `node tests/build.test.cjs` and `node tests/probe-ui.test.cjs`. These tests use synthetic data.
