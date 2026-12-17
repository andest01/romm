# Search2.romModel notes

`Search2RomModel = Partial<SimpleRomSchema> & Search2RomModelFacts`: a rom is anything that carries the basic facts. `Search2RomModelFacts` is a `Pick` of `SimpleRomSchema`, so each fact keeps the generated type and a renamed or removed field fails the type check.

## The basic facts

> "our golden type for the loaded rom state is very very very small. It should be expanded a bit to include some extremely basic facts like title, rom_id, some other stuff but not fully and completely what we need."

> "That type needs to be the lingua franca of most of teh `games` section and possibly some of the details section."

| Fact                    | Why every renderer can count on it              |
| ----------------------- | ----------------------------------------------- |
| `id`                    | identity, memory, selection                     |
| `name`                  | the title, when a provider matched              |
| `fs_name_no_tags`       | the title when `name` is empty; never null      |
| `platform_id`           | grouping and filtering without a string compare |
| `platform_display_name` | the platform line under a title                 |
| `path_cover_small`      | a plain cover; null shows a placeholder         |

`search2RomModelTitle(rom)` is the one title rule: `name`, else `fs_name_no_tags`. Anything beyond the facts stays optional, and a renderer that needs more declares its own `Pick`. Tests and stories build roms with `search2FixturesRom(id, name?)`.

## Why it has a file to itself

"I want one file for one central type -- the actual rom type that makes the design 'indifferent'. That calls it out and helps me remember it." "This is a bad file that will raise eyebrows but it will force the subject to be broached, which serves me."

## The core challenge

"We will make it _indifferent_ to the shape at hand, but we also need to ensure that the consequence of what we're trying to do (show roms with more than just IDs on them -- but names, images, etc) also work. that's a core challenge of this feature. I'm aiming to remove the slop but use AI."

- The store never names the concrete rom shape; it is generic over `TRomModel extends Search2RomModel`.
- Each renderer declares the `Pick` of the rom it needs. `strictTemplates` then proves that a slim rom still renders names and covers.
- Covers need the provider blobs `useCoverArt` reads (`ss_metadata`, `gamelist_metadata`, `launchbox_metadata`), so a cover renderer's `Pick` includes them.
- This is the alternative to a `fields` query param, which gantoine turned down (#5798). A generic root store avoids touching the 44 files that read the full rom.
