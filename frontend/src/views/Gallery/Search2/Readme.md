put the stuff here because it's easier to just gather this stuff up and see the structure of this feature, and THEN when we like it or not we break it back up into the wider app in the right way.

For now, it's my way. the way i want to do it.

In this folder, we have moved most of our new search stuff, renaming it Search2 because that's easier to know what it is.

New Search is now named Search2.

Search2

- readme.md - this file
- Search2.*.ts - all core types
- Search2.state.ts - all the core state files or whatever we had previously.
- /state - core pieces of state and types etc. Implementation details for pinia etc, tests, etc. NOT necessarily the core types of this operation, e.g. Search2RomModel
- /query - all the query code (was header)
- /advanced-search - all the advanced search code (was sidebar)
- /games - all the games code (was content)

Each of these may have further directories.

sidebar, hea
